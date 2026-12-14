from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .permissions import IsAdminRole
from .models import User

# Sesuaikan nama model dengan aplikasi guides Anda.
from guides.models import GuideTopic, GuideBlock


class AdminDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        data = {
            "total_users": User.objects.filter(
                role="user"
            ).count(),

            "total_admins": User.objects.filter(
                role="admin"
            ).count(),

            "total_topics": GuideTopic.objects.count(),

            "total_blocks": GuideBlock.objects.count(),
        }

        return Response(data)
