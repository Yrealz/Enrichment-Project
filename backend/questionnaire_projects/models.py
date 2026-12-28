from django.conf import settings
from django.db import models


class QuestionnaireProject(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('completed', 'Selesai'),
        ('archived', 'Diarsipkan'),
    ]

    project_id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='questionnaire_projects',
        db_column='user_id',
    )
    project_title = models.CharField(max_length=255)
    project_description = models.TextField(blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='draft')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'questionnaire_projects'
        ordering = ['-updated_at']

    def __str__(self):
        return self.project_title


class ProjectObjective(models.Model):
    objective_id = models.BigAutoField(primary_key=True)
    project = models.ForeignKey(
        QuestionnaireProject, on_delete=models.CASCADE,
        related_name='objectives', db_column='project_id'
    )
    objective_number = models.PositiveIntegerField()
    objective_description = models.TextField()
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'project_objectives'
        ordering = ['sort_order', 'objective_number']
        constraints = [models.UniqueConstraint(
            fields=['project', 'objective_number'], name='uq_objective_number_per_project'
        )]

    def __str__(self):
        return f'Tujuan {self.objective_number} - {self.project.project_title}'


class ResearchVariable(models.Model):
    MEASUREMENT_CHOICES = [
        ('direct', 'Diukur langsung'),
        ('indirect', 'Diukur tidak langsung'),
    ]

    variable_id = models.BigAutoField(primary_key=True)
    objective = models.ForeignKey(
        ProjectObjective, on_delete=models.CASCADE,
        related_name='variables', db_column='objective_id'
    )
    variable_code = models.CharField(max_length=20)
    variable_name = models.CharField(max_length=255)
    variable_definition = models.TextField(blank=True)
    measurement_type = models.CharField(max_length=20, choices=MEASUREMENT_CHOICES)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'research_variables'
        ordering = ['display_order', 'variable_id']
        constraints = [models.UniqueConstraint(
            fields=['objective', 'variable_code'], name='uq_variable_code_per_objective'
        )]

    def __str__(self):
        return f'{self.variable_code} - {self.variable_name}'


class VariableDimension(models.Model):
    dimension_id = models.BigAutoField(primary_key=True)
    variable = models.ForeignKey(
        ResearchVariable, on_delete=models.CASCADE,
        related_name='dimensions', db_column='variable_id'
    )
    dimension_name = models.CharField(max_length=255)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'variable_dimensions'
        ordering = ['display_order', 'dimension_id']

    def __str__(self):
        return self.dimension_name


class VariableIndicator(models.Model):
    indicator_id = models.BigAutoField(primary_key=True)

    variable = models.ForeignKey(
        ResearchVariable, on_delete=models.CASCADE,
        related_name='indicators', db_column='variable_id'
    )

    dimension = models.ForeignKey(
        VariableDimension, on_delete=models.SET_NULL,
        related_name='indicators', db_column='dimension_id',
        null=True, blank=True
    )

    indicator_name = models.CharField(max_length=255)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'variable_indicators'
        ordering = ['display_order', 'indicator_id']

    def __str__(self):
        return self.indicator_name

class ResponseScale(models.Model):
    SCALE_CHOICES = [
        ('binary', 'Biner'),
        ('likert', 'Likert'),
        ('custom', 'Kustom'),
    ]

    scale_id = models.BigAutoField(primary_key=True)
    variable = models.OneToOneField(
        ResearchVariable, on_delete=models.CASCADE,
        related_name='response_scale', db_column='variable_id'
    )
    scale_name = models.CharField(max_length=100)
    scale_type = models.CharField(max_length=30, choices=SCALE_CHOICES)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'response_scales'
        ordering = ['display_order', 'scale_id']

    def __str__(self):
        return self.scale_name


class ResponseOption(models.Model):
    option_id = models.BigAutoField(primary_key=True)
    scale = models.ForeignKey(
        ResponseScale, on_delete=models.CASCADE,
        related_name='options', db_column='scale_id'
    )
    option_label = models.CharField(max_length=255)
    option_value = models.CharField(max_length=100)
    score = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'response_options'
        ordering = ['display_order', 'option_id']

    def __str__(self):
        return self.option_label


class QuestionnaireQuestion(models.Model):
    question_id = models.BigAutoField(primary_key=True)
    variable = models.ForeignKey(
        ResearchVariable, on_delete=models.CASCADE,
        related_name='questions', db_column='variable_id'
    )
    indicator = models.ForeignKey(
        VariableIndicator, on_delete=models.SET_NULL,
        related_name='questions', db_column='indicator_id',
        null=True, blank=True
    )
    question_text = models.TextField()
    is_required = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'questionnaire_questions'
        ordering = ['display_order', 'question_id']

    def __str__(self):
        return self.question_text[:100]
