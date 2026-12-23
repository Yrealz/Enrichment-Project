from django.urls import path

from .views import (
    QuestionnaireProjectListCreateView,
    QuestionnaireProjectDetailView,
)

urlpatterns = [
    path(
        '',
        QuestionnaireProjectListCreateView.as_view(),
        name='questionnaire-project-list-create',
    ),

    path(
        '<int:project_id>/',
        QuestionnaireProjectDetailView.as_view(),
        name='questionnaire-project-detail',
    ),
]
