from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):

    message = "Akses hanya diperbolehkan untuk admin website."

    def has_permission(self, request, view):

        user = request.user

        return (
            user
            and user.is_authenticated
            and user.is_active
            and user.role == "admin"
        )
