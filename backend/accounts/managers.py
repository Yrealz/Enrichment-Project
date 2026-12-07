from django.contrib.auth.base_user import BaseUserManager

class UserManager(BaseUserManager):

    def create_user(
        self,
        email,
        full_name,
        password=None,
        **extra_fields
    ):
        if not email:
            raise ValueError("Email harus diisi")

        if not full_name:
            raise ValueError("Nama lengkap harus diisi")

        email = self.normalize_email(email)

        user = self.model(
            email=email,
            full_name=full_name,
            **extra_fields
        )

        user.set_password(password)
        user.save(using=self._db)

        return user

    def create_superuser(
        self,
        email,
        full_name,
        password=None,
        **extra_fields
    ):
        extra_fields.setdefault("role", "admin")
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("role") != "admin":
            raise ValueError(
                "Superuser harus memiliki role admin"
            )

        if extra_fields.get("is_superuser") is not True:
            raise ValueError(
                "Superuser harus memiliki is_superuser=True"
            )

        return self.create_user(
            email=email,
            full_name=full_name,
            password=password,
            **extra_fields
        )
