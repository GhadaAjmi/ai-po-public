from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.pipeline.views import PipelineRunViewSet

router = DefaultRouter()
router.register(r"runs", PipelineRunViewSet, basename="pipeline-run")

urlpatterns = [
    path("", include(router.urls)),
]
