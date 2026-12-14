from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import RegisterView, ProfileView, CreateAdminView

from .admin_views import AdminDashboardView

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),

    path("login/", TokenObtainPairView.as_view(), name="login"),

    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    path("profile/", ProfileView.as_view(), name="profile"),

    path("create-admin/", CreateAdminView.as_view(), name="create_admin"),

    path("dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),

]
