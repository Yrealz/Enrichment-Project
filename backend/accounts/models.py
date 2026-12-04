from django.db import models
from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin
)
from .managers import UserManager

# Create your models here.
class User(AbstractBaseUser, PermissionsMixin):

    ROLE_CHOICES = [
        ("user", "User"),
        ("admin", "Admin"),
    ]

    user_id = models.BigAutoField(        
        primary_key=True
    )

    full_name = models.CharField(
        max_length=150
    )

    email = models.EmailField(
        max_length=150,
        unique=True
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="user"
    )

    is_active = models.BooleanField(
        default=True
    )

    date_joined = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    @property
    def id(self):
        return self.user_id
    
    @property
    def is_staff(self):
        return self.role == "admin"

    def __str__(self):
        return self.email

    class Meta:
        db_table = "users"
