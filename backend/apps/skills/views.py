from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .models import Skill, UserSkill

from .serializers import (
    SkillSerializer,
    UserSkillSerializer
)


class SkillViewSet(viewsets.ModelViewSet):

    queryset = Skill.objects.all()

    serializer_class = SkillSerializer

    #permission_classes = [IsAuthenticated]
    permission_classes = [permissions.AllowAny]

class UserSkillViewSet(viewsets.ModelViewSet):
    permission_classes = [AllowAny]
    #permission_classes = [IsAuthenticated]

    queryset = UserSkill.objects.select_related(
        "user",
        "skill"
    )

    serializer_class = UserSkillSerializer
    @action(detail=False, url_path="user/(?P<user_id>[^/.]+)")
    def by_user(self, request, user_id):
        skills = self.queryset.filter(user_id=user_id)
        return Response(self.get_serializer(skills, many=True).data)
