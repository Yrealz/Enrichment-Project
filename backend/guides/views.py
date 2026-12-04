from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .models import GuidePage, GuideBlock
from .serializers import (
    GuidePageSerializer,
    GuideBlockSerializer,
)
from .permissions import IsAdminUserRole

# User dan Admin dapat membaca materi
class GuidePageView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        page = get_object_or_404(
            GuidePage,
            is_published=True
        )

        serializer = GuidePageSerializer(page)

        return Response(serializer.data)


# Admin dapat mengubah blok materi
class GuideBlockDetailView(APIView):
    permission_classes = [IsAdminUserRole]

    def patch(self, request, block_id):
        block = get_object_or_404(
            GuideBlock,
            block_id=block_id
        )

        serializer = GuideBlockSerializer(
            block,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save(updated_by=request.user)

        return Response(serializer.data)

    def delete(self, request, block_id):
        block = get_object_or_404(
            GuideBlock,
            block_id=block_id
        )

        block.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )