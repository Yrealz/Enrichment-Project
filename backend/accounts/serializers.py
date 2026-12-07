from rest_framework import serializers
from .models import User


class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={"input_type": "password"}
    )

    class Meta:
        model = User

        fields = [
            "user_id",
            "full_name",
            "email",
            "password",
        ]

        read_only_fields = ["user_id"]

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):

        # Selalu membuat akun user.
        # Role tidak pernah diambil dari frontend.
        return User.objects.create_user(
            full_name=validated_data["full_name"],
            email=validated_data["email"],
            password=validated_data["password"],
            role="user"
        )

class CreateAdminSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={"input_type": "password"}
    )

    class Meta:
        model = User

        fields = [
            "user_id",
            "full_name",
            "email",
            "password",
        ]

        read_only_fields = ["user_id"]

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):

        return User.objects.create_user(
            full_name=validated_data["full_name"],
            email=validated_data["email"],
            password=validated_data["password"],
            role="admin"
        )

class UserProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            "user_id",
            "full_name",
            "email",
            "role",
            "is_active",
        ]

        read_only_fields = fields
