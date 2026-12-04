from django.urls import path
from .views import (
    GuidePageView,
    GuideBlockDetailView,
)

urlpatterns = [
    path('', GuidePageView.as_view(), name='guide-page'),
    path(
        'blocks/<int:block_id>/',
        GuideBlockDetailView.as_view(),
        name='guide-block-detail'
    ),
]