from rest_framework.permissions import BasePermission

class IsAdminUserRole(BasePermission):
    message = 'Hanya admin yang dapat mengubah materi panduan.'

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.role == 'admin'
                or user.is_superuser
            )
        )