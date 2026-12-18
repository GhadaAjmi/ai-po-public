from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import serializers

from apps.skills.models import Skill
from apps.skills.serializers import SkillSerializer

from .models import Project, ProjectMembership, ProjectRequiredSkill

User = get_user_model()


class UserMinimalSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()

    class Meta:
        model = User
        fields = ["id", "email", "username", "full_name", "avatar"]


class ProjectMembershipSerializer(serializers.ModelSerializer):
    """
    Représente un membre (ou une invitation en attente) d'un projet.
    """

    user = UserMinimalSerializer(read_only=True)
    invited_by = UserMinimalSerializer(read_only=True)
    project = serializers.IntegerField(source="project_id", read_only=True)

    class Meta:
        model = ProjectMembership
        fields = [
            "id", "user", "role", "status", "invited_by",
            "responded_at", "joined_at", "project",
        ]
        read_only_fields = [
            "id", "status", "invited_by", "responded_at", "joined_at", "project",
        ]


class ProjectMembershipInviteSerializer(serializers.Serializer):
    """
    Invite un membre déjà inscrit sur la plateforme : crée une adhésion
    à l'état PENDING, jamais un ajout direct -- c'est au membre invité
    d'accepter ou de refuser (voir respond()/ProjectMembershipRespondSerializer).
    """

    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=ProjectMembership.Role.choices)

    def validate_email(self, value):
        try:
            self.user = User.objects.get(email=value)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                "Aucun utilisateur trouvé avec cet email."
            )
        return value

    def save(self, project, invited_by=None):
        existing = ProjectMembership.objects.filter(project=project, user=self.user).first()
        if existing and existing.status == ProjectMembership.Status.ACCEPTED:
            raise serializers.ValidationError(
                "Cet utilisateur est déjà membre du projet."
            )
        if existing and existing.status == ProjectMembership.Status.PENDING:
            raise serializers.ValidationError(
                "Une invitation est déjà en attente pour cet utilisateur."
            )

        membership, _created = ProjectMembership.objects.update_or_create(
            project=project,
            user=self.user,
            defaults={
                "role": self.validated_data["role"],
                "status": ProjectMembership.Status.PENDING,
                "invited_by": invited_by if invited_by and invited_by.is_authenticated else None,
                "responded_at": None,
            }
        )
        return membership


class ProjectMembershipRespondSerializer(serializers.Serializer):
    """Reponse (acceptation/refus) d'un membre a une invitation."""

    ACTION_CHOICES = ("accept", "decline")

    action = serializers.ChoiceField(choices=ACTION_CHOICES)

    def save(self, membership):
        membership.status = (
            ProjectMembership.Status.ACCEPTED
            if self.validated_data["action"] == "accept"
            else ProjectMembership.Status.DECLINED
        )
        membership.responded_at = timezone.now()
        membership.save(update_fields=["status", "responded_at"])
        return membership


class ProjectRequiredSkillSerializer(serializers.ModelSerializer):
    skill = SkillSerializer(read_only=True)
    skill_id = serializers.PrimaryKeyRelatedField(
        source="skill", queryset=Skill.objects.all(), write_only=True
    )

    class Meta:
        model = ProjectRequiredSkill
        fields = ["id", "skill", "skill_id", "min_level", "priority", "created_at"]
        read_only_fields = ["id", "created_at"]


class MemberSuggestionSerializer(serializers.Serializer):
    """
    Serialise le resultat (dict, pas une instance de modele) produit
    par apps.projects.member_suggestion.suggest_members().
    """

    user = UserMinimalSerializer()
    score = serializers.FloatField()
    coverage = serializers.FloatField()
    matched_skills = serializers.ListField(child=serializers.DictField())
    missing_skills = serializers.ListField(child=serializers.DictField())


def _compute_progress(project) -> int:
    """
    Avancement REEL d'un projet : proportion des 5 phases du pipeline IA
    (Discovery/Requirements/Backlog/Delivery/Monitoring) deja validees
    par un humain -- pas une valeur figee deduite du seul `status` du
    projet (l'ancien comportement, cote frontend, renvoyait 20% pour
    TOUT projet en statut DRAFT quelle que soit son activite reelle).
    """
    from apps.pipeline.models import PipelineRun

    validated_phases = (
        PipelineRun.objects
        .filter(project=project, status=PipelineRun.Status.VALIDATED)
        .values_list("phase", flat=True)
        .distinct()
        .count()
    )
    total_phases = len(PipelineRun.Phase.choices)
    return round(validated_phases / total_phases * 100) if total_phases else 0


class ProjectSerializer(serializers.ModelSerializer):
    owner = UserMinimalSerializer(read_only=True)
    members = serializers.SerializerMethodField()
    memberships = ProjectMembershipSerializer(many=True, read_only=True)
    required_skills = ProjectRequiredSkillSerializer(many=True, read_only=True)
    progress = serializers.SerializerMethodField()
    epics_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "organization", "name", "description", "vision",
            "business_goal", "status", "methodology", "product_type",
            "priority", "start_date", "end_date", "owner", "members",
            "memberships", "required_skills", "progress", "epics_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "progress", "epics_count", "created_at", "updated_at"]

    def get_progress(self, obj) -> int:
        return _compute_progress(obj)

    def get_epics_count(self, obj) -> int:
        return obj.epics.count()

    def get_members(self, obj):
        # Seules les adhesions ACCEPTED comptent comme "membres" : une
        # invitation PENDING cree deja une ligne ProjectMembership (donc
        # apparait dans obj.members, le M2M brut) mais ne doit pas
        # s'afficher comme membre actif tant qu'elle n'est pas acceptee.
        accepted_users = [
            m.user for m in obj.memberships.all()
            if m.status == ProjectMembership.Status.ACCEPTED
        ]
        return UserMinimalSerializer(accepted_users, many=True).data

    # member_ids retiré : la gestion des membres passe désormais
    # exclusivement par les actions dédiées du ViewSet (invite/remove/update role)


class ProjectDetailSerializer(serializers.ModelSerializer):
    owner = UserMinimalSerializer(read_only=True)
    members = serializers.SerializerMethodField()
    memberships = ProjectMembershipSerializer(many=True, read_only=True)
    required_skills = ProjectRequiredSkillSerializer(many=True, read_only=True)
    progress = serializers.SerializerMethodField()
    epics_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "organization", "name", "description", "vision",
            "business_goal", "status", "methodology", "product_type",
            "priority", "start_date", "end_date", "owner", "members",
            "memberships", "required_skills", "progress", "epics_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "owner", "progress", "epics_count", "created_at", "updated_at"]

    def get_progress(self, obj) -> int:
        return _compute_progress(obj)

    def get_epics_count(self, obj) -> int:
        return obj.epics.count()

    def get_members(self, obj):
        # Seules les adhesions ACCEPTED comptent comme "membres" : une
        # invitation PENDING cree deja une ligne ProjectMembership (donc
        # apparait dans obj.members, le M2M brut) mais ne doit pas
        # s'afficher comme membre actif tant qu'elle n'est pas acceptee.
        accepted_users = [
            m.user for m in obj.memberships.all()
            if m.status == ProjectMembership.Status.ACCEPTED
        ]
        return UserMinimalSerializer(accepted_users, many=True).data