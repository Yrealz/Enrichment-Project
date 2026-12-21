from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status

from .models import User
from .serializers import (
    RegisterSerializer,
    CreateAdminSerializer,
    UserProfileSerializer
)
from .permissions import IsAdminRole

class RegisterView(generics.CreateAPIView):

    queryset = User.objects.all()

    serializer_class = RegisterSerializer

    authentication_classes = []
    permission_classes = [AllowAny]


class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        serializer = UserProfileSerializer(
            request.user
        )

        return Response(serializer.data)

class CreateAdminView(generics.CreateAPIView):

    queryset = User.objects.all()

    serializer_class = CreateAdminSerializer

    permission_classes = [
        IsAuthenticated,
        IsAdminRole
    ]

    def create(self, request, *args, **kwargs):

        response = super().create(
            request,
            *args,
            **kwargs
        )

        response.data["message"] = (
            "Akun admin berhasil dibuat."
        )

        return response
