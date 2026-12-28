from rest_framework import generics, permissions

from .models import QuestionnaireProject
from .serializers import QuestionnaireProjectSerializer

class QuestionnaireProjectListCreateView(
    generics.ListCreateAPIView
):
    serializer_class = QuestionnaireProjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return QuestionnaireProject.objects.filter(
            user=self.request.user
        ).prefetch_related(
            'objectives__variables__dimensions__indicators__questions',
            'objectives__variables__response_scale__options',
            'objectives__variables__questions',
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class QuestionnaireProjectDetailView(
    generics.RetrieveUpdateDestroyAPIView
):
    serializer_class = QuestionnaireProjectSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'project_id'

    def get_queryset(self):
        return QuestionnaireProject.objects.filter(
            user=self.request.user
        ).prefetch_related(
            'objectives__variables__dimensions',
            'objectives__variables__indicators__questions',
            'objectives__variables__response_scale__options',
            'objectives__variables__questions',
        )
