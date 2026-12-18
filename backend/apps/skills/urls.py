from django.urls import include, path

from rest_framework.routers import DefaultRouter

from .views import (
    SkillViewSet,
    UserSkillViewSet
)



router = DefaultRouter()

router.register("all", SkillViewSet, basename="skill")
router.register("user-skills", UserSkillViewSet, basename="user-skill")
urlpatterns = [

    path("",  include(router.urls))

]