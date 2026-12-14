from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import GuidePage, GuideBlock, ResearchMaterials
from .serializers import (
    GuidePageSerializer,
    GuideBlockSerializer,
    GuidePageAdminSerializer,
    ResearchMaterialsSerializer,
)
from .permissions import IsAdminUserRole


class GuidePageView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        page = GuidePage.objects.prefetch_related(
            "topics__blocks",
            "topics__sources",
        ).filter(is_published=True).first()

        if not page:
            return Response(
                {"detail": "Data panduan belum tersedia."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = GuidePageSerializer(page)

        return Response(serializer.data)


class GuidePageAdminView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUserRole]

    def get(self, request):
        page = GuidePage.objects.prefetch_related(
            "topics__blocks",
            "topics__sources",
        ).first()

        if not page:
            return Response(
                {"detail": "Data panduan belum tersedia."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = GuidePageAdminSerializer(page)
        return Response(serializer.data)

    def put(self, request):
        page = GuidePage.objects.filter().first()

        if not page:
            return Response(
                {"detail": "Data panduan belum tersedia."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = GuidePageAdminSerializer(
            page,
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        page.refresh_from_db()

        response_serializer = GuidePageAdminSerializer(page)
        return Response(response_serializer.data)


class GuideBlockDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUserRole]

    def patch(self, request, block_id):
        block = get_object_or_404(
            GuideBlock,
            block_id=block_id,
        )

        serializer = GuideBlockSerializer(
            block,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(raise_exception=True)
        serializer.save(updated_by=request.user)

        return Response(serializer.data)

    def delete(self, request, block_id):
        block = get_object_or_404(
            GuideBlock,
            block_id=block_id,
        )

        block.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)


class ResearchMaterialsView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [
            IsAuthenticated(),
            IsAdminUserRole(),
        ]

    def get(self, request):
        materials, _ = ResearchMaterials.objects.get_or_create(
            pk=1,
            defaults={"data": {}},
        )

        serializer = ResearchMaterialsSerializer(materials)
        return Response(serializer.data)

    def put(self, request):
        materials, _ = ResearchMaterials.objects.get_or_create(
            pk=1,
            defaults={"data": {}},
        )

        serializer = ResearchMaterialsSerializer(
            materials,
            data=request.data,
            partial=True,
        )
        
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)
