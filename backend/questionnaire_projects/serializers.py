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
    questions = QuestionnaireQuestionSerializer(many=True, required=False)

    class Meta:
        model = VariableIndicator
        fields = ['indicator_id', 'indicator_name', 'display_order', 'questions']


class VariableDimensionSerializer(serializers.ModelSerializer):
    dimension_id = serializers.IntegerField(read_only=True)
    indicators = VariableIndicatorSerializer(many=True, required=False)

    class Meta:
        model = VariableDimension
        fields = ['dimension_id', 'dimension_name', 'display_order', 'indicators']


class ResearchVariableSerializer(serializers.ModelSerializer):
    variable_id = serializers.IntegerField(read_only=True)
    dimensions = VariableDimensionSerializer(many=True, required=False)
    response_scale = ResponseScaleSerializer(required=False)
    questions = QuestionnaireQuestionSerializer(many=True, required=False)

    class Meta:
        model = ResearchVariable
        fields = [
            'variable_id', 'variable_code', 'variable_name',
            'variable_definition', 'measurement_type', 'display_order',
            'dimensions', 'response_scale', 'questions'
        ]

    def validate(self, attrs):
        variable_name = attrs.get('variable_name', '').strip()

        if not variable_name:
            raise serializers.ValidationError({
                'variable_name': 'Nama variabel wajib diisi.'
            })

        measurement_type = attrs.get('measurement_type')

        if measurement_type not in ['direct', 'indirect']:
            raise serializers.ValidationError({
                'measurement_type': 'Jenis pengukuran tidak valid.'
            })

        questions = attrs.get('questions', [])
        dimensions = attrs.get('dimensions', [])

        direct_question_count = len([
            question
            for question in questions
            if question.get('question_text', '').strip()
        ])

        indicator_question_count = sum(
            len([
                question
                for question in indicator.get('questions', [])
                if question.get('question_text', '').strip()
            ])
            for dimension in dimensions
            for indicator in dimension.get('indicators', [])
        )

        total_questions = (
            direct_question_count +
            indicator_question_count
        )

        if total_questions < 3:
            raise serializers.ValidationError({
                'questions': (
                    'Setiap variabel harus memiliki minimal '
                    '3 pertanyaan.'
                )
            })

        response_scale = attrs.get('response_scale')

        if not response_scale:
            raise serializers.ValidationError({
                'response_scale': (
                    'Jenis skala dan opsi jawaban wajib ditentukan.'
                )
            })

        return attrs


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
        project = QuestionnaireProject.objects.create(**validated_data)

        for objective_data in objectives_data:
            variables_data = objective_data.pop('variables', [])
            objective = ProjectObjective.objects.create(project=project, **objective_data)
            for variable_data in variables_data:
                dimensions_data = variable_data.pop('dimensions', [])
                scale_data = variable_data.pop('response_scale', None)
                questions_data = variable_data.pop('questions', [])
                variable = ResearchVariable.objects.create(objective=objective, **variable_data)

                for dimension_data in dimensions_data:
                    indicators_data = dimension_data.pop('indicators', [])
                    dimension = VariableDimension.objects.create(variable=variable, **dimension_data)
                    for indicator_data in indicators_data:
                        indicator_questions = indicator_data.pop('questions', [])
                        indicator = VariableIndicator.objects.create(
                            variable=variable, dimension=dimension, **indicator_data
                        )
                        for question_data in indicator_questions:
                            question_data.pop('indicator_id', None)
                            QuestionnaireQuestion.objects.create(
                                variable=variable, indicator=indicator, **question_data
                            )

                if scale_data:
                    options_data = scale_data.pop('options', [])
                    scale = ResponseScale.objects.create(variable=variable, **scale_data)
                    ResponseOption.objects.bulk_create([
                        ResponseOption(scale=scale, **option) for option in options_data
                    ])

                for question_data in questions_data:
                    indicator_id = question_data.pop('indicator_id', None)
                    indicator = None
                    if indicator_id is not None:
                        indicator = VariableIndicator.objects.filter(
                            indicator_id=indicator_id, variable=variable
                        ).first()
                        if indicator is None:
                            raise serializers.ValidationError(
                                {'questions': 'Indikator pertanyaan harus berasal dari variabel yang sama.'}
                            )
                    QuestionnaireQuestion.objects.create(
                        variable=variable, indicator=indicator, **question_data
                    )
        return project
