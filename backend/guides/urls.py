from django.urls import path
from .views import (
    GuidePageView,
    GuidePageAdminView,
    GuideBlockDetailView, 
    ResearchMaterialsView, 
)

urlpatterns = [
    path('', GuidePageView.as_view(), name='guide-page'),
    path('admin/', GuidePageAdminView.as_view(), name='guide-page-admin'),
    path('blocks/<int:block_id>/', GuideBlockDetailView.as_view(), name='guide-block-detail'),
    path('research-materials/', ResearchMaterialsView.as_view(), name='research-materials'),
]