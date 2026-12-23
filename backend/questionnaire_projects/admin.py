from django.contrib import admin
from .models import (
    QuestionnaireProject, ProjectObjective, ResearchVariable,
    VariableDimension, VariableIndicator, ResponseScale,
    ResponseOption, QuestionnaireQuestion,
)

admin.site.register([
    QuestionnaireProject, ProjectObjective, ResearchVariable,
    VariableDimension, VariableIndicator, ResponseScale,
    ResponseOption, QuestionnaireQuestion,
])
