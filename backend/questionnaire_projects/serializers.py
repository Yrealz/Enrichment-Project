from django.db import transaction
from rest_framework import serializers

from .models import (
    QuestionnaireProject, ProjectObjective, ResearchVariable,
    VariableDimension, VariableIndicator, ResponseScale,
    ResponseOption, QuestionnaireQuestion,
)


class ResponseOptionSerializer(serializers.ModelSerializer):
    option_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = ResponseOption
        fields = ['option_id', 'option_label', 'option_value', 'score', 'display_order']


class ResponseScaleSerializer(serializers.ModelSerializer):
    scale_id = serializers.IntegerField(read_only=True)
    options = ResponseOptionSerializer(many=True)

    class Meta:
        model = ResponseScale
        fields = ['scale_id', 'scale_name', 'scale_type', 'display_order', 'options']

    def validate(self, attrs):
        scale_type = attrs.get('scale_type')
        options = attrs.get('options', [])
        if scale_type == 'binary' and len(options) != 2:
            raise serializers.ValidationError({'options': 'Skala biner harus memiliki tepat 2 opsi.'})
        if scale_type == 'likert' and len(options) < 2:
            raise serializers.ValidationError({'options': 'Skala Likert harus memiliki minimal 2 opsi.'})
        if len(options) < 2:
            raise serializers.ValidationError({'options': 'Minimal harus ada 2 opsi jawaban.'})
        return attrs


class QuestionnaireQuestionSerializer(serializers.ModelSerializer):
    question_id = serializers.IntegerField(read_only=True)
    indicator_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = QuestionnaireQuestion
        fields = [
            'question_id', 'indicator_id', 'question_text',
            'is_required', 'display_order'
        ]


class VariableIndicatorSerializer(serializers.ModelSerializer):
    indicator_id = serializers.IntegerField(read_only=True)
    dimension_order = serializers.IntegerField(
        required=False,
        allow_null=True,
        write_only=True
    )
    dimension_id = serializers.IntegerField(
        read_only=True,
        allow_null=True
    )
    questions = QuestionnaireQuestionSerializer(
        many=True,
        required=False
    )

    class Meta:
        model = VariableIndicator
        fields = [
            'indicator_id',
            'indicator_name',
            'display_order',
            'dimension_id',
            'dimension_order',
            'questions',
        ]

    def validate(self, attrs):
        name = attrs.get('indicator_name', '').strip()

        if not name:
            raise serializers.ValidationError({
                'indicator_name': 'Nama indikator wajib diisi.'
            })

        questions = attrs.get('questions', [])
        valid_questions = [
            question
            for question in questions
            if question.get('question_text', '').strip()
        ]

        if len(valid_questions) < 1:
            raise serializers.ValidationError({
                'questions': (
                    'Setiap indikator wajib memiliki minimal satu pertanyaan.'
                )
            })

        return attrs


class VariableDimensionSerializer(serializers.ModelSerializer):
    dimension_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = VariableDimension
        fields = [
            'dimension_id',
            'dimension_name',
            'display_order',
        ]

    def validate_dimension_name(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                'Nama dimensi wajib diisi apabila dimensi dibuat.'
            )
        return value


class ResearchVariableSerializer(serializers.ModelSerializer):
    variable_id = serializers.IntegerField(read_only=True)

    dimensions = VariableDimensionSerializer(
        many=True,
        required=False
    )

    indicators = VariableIndicatorSerializer(
        many=True,
        required=False
    )

    response_scale = ResponseScaleSerializer(required=False)
    questions = QuestionnaireQuestionSerializer(
        many=True,
        required=False
    )

    class Meta:
        model = ResearchVariable
        fields = [
            'variable_id',
            'variable_code',
            'variable_name',
            'variable_definition',
            'measurement_type',
            'display_order',
            'dimensions',
            'indicators',
            'response_scale',
            'questions',
        ]

class ProjectObjectiveSerializer(serializers.ModelSerializer):
    objective_id = serializers.IntegerField(read_only=True)
    variables = ResearchVariableSerializer(many=True, required=False)

    class Meta:
        model = ProjectObjective
        fields = [
            'objective_id', 'objective_number', 'objective_description',
            'sort_order', 'variables'
        ]


class QuestionnaireProjectSerializer(serializers.ModelSerializer):
    project_id = serializers.IntegerField(read_only=True)
    objectives = ProjectObjectiveSerializer(many=True, required=False)

    class Meta:
        model = QuestionnaireProject
        fields = [
            'project_id', 'project_title', 'project_description',
            'status', 'created_at', 'updated_at', 'objectives'
        ]
        read_only_fields = ['status', 'created_at', 'updated_at']

    def validate(self, attrs):
        if not attrs.get('project_title', '').strip():
            raise serializers.ValidationError({'project_title': 'Judul proyek wajib diisi.'})
        objectives = attrs.get('objectives', [])
        numbers = [item.get('objective_number') for item in objectives]
        if len(numbers) != len(set(numbers)):
            raise serializers.ValidationError({'objectives': 'Nomor tujuan tidak boleh duplikat.'})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        objectives_data = validated_data.pop('objectives', [])

        project = QuestionnaireProject.objects.create(
            **validated_data
        )

        for objective_data in objectives_data:
            variables_data = objective_data.pop('variables', [])

            objective = ProjectObjective.objects.create(
                project=project,
                **objective_data
            )

            for variable_data in variables_data:
                dimensions_data = variable_data.pop('dimensions', [])
                indicators_data = variable_data.pop('indicators', [])
                scale_data = variable_data.pop('response_scale', None)
                questions_data = variable_data.pop('questions', [])

                variable = ResearchVariable.objects.create(
                    objective=objective,
                    **variable_data
                )

                dimensions_by_order = {}

                for dimension_data in dimensions_data:
                    dimension = VariableDimension.objects.create(
                        variable=variable,
                        **dimension_data
                    )

                    dimensions_by_order[dimension.display_order] = dimension

                for indicator_data in indicators_data:
                    indicator_questions = indicator_data.pop(
                        'questions', []
                    )

                    dimension_order = indicator_data.pop(
                        'dimension_order', None
                    )

                    dimension = (
                        dimensions_by_order.get(dimension_order)
                        if dimension_order is not None
                        else None
                    )

                    indicator = VariableIndicator.objects.create(
                        variable=variable,
                        dimension=dimension,
                        **indicator_data
                    )

                    # 3. Setiap pertanyaan terhubung dengan indikator.
                    for question_data in indicator_questions:
                        QuestionnaireQuestion.objects.create(
                            variable=variable,
                            indicator=indicator,
                            **question_data
                        )

                if scale_data:
                    options_data = scale_data.pop('options', [])

                    scale = ResponseScale.objects.create(
                        variable=variable,
                        **scale_data
                    )

                    ResponseOption.objects.bulk_create([
                        ResponseOption(
                            scale=scale,
                            **option
                        )
                        for option in options_data
                    ])

                for question_data in questions_data:
                    QuestionnaireQuestion.objects.create(
                        variable=variable,
                        indicator=None,
                        **question_data
                    )

        return project
