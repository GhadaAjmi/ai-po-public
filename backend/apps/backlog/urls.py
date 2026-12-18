from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import *

app_name = "backlog"

router = DefaultRouter()
router.register(r"epics", EpicViewSet, basename="epic")
router.register(r"user-stories", UserStoryViewSet, basename="user-story")
router.register(r"acceptance-criteria", AcceptanceCriteriaViewSet, basename="acceptance-criteria")
router.register(r"uat-scenarios", UatScenarioViewSet, basename="uat-scenario")
router.register(r"story-dependencies", StoryDependencyViewSet, basename="story-dependency")
router.register(r"story-labels", StoryLabelViewSet, basename="story-label")

urlpatterns = [
    path("", include(router.urls)),
]