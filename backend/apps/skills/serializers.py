from rest_framework import serializers

from .models import Skill, UserSkill


class SkillSerializer(serializers.ModelSerializer):

    class Meta:

        model = Skill

        fields = "__all__"


class UserSkillSerializer(serializers.ModelSerializer):

    user_name = serializers.ReadOnlyField(source="user.full_name"
)

    skill_name = serializers.ReadOnlyField(
        source="skill.name"
    )

    class Meta:

        model = UserSkill

        fields = [

            "id",

            "user",

            "user_name",

            "skill",

            "skill_name",

            "level",

            "years_of_experience",

            "certified",
            "created_at",

            "updated_at"

        ]

        read_only_fields = [

            "id",

            "created_at",

            "updated_at"

        ]