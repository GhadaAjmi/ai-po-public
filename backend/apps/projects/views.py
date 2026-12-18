from django.contrib.auth import get_user_model

from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import IsProjectManager, PROJECT_MANAGER_ROLES

from .member_suggestion import suggest_members
from .models import Project, ProjectMembership, ProjectRequiredSkill
from .serializers import (
    ProjectSerializer,
    ProjectDetailSerializer,
    ProjectMembershipSerializer,
    ProjectMembershipInviteSerializer,
    ProjectMembershipRespondSerializer,
    ProjectRequiredSkillSerializer,
    MemberSuggestionSerializer,
)

User = get_user_model()

MANAGER_ONLY_ACTIONS = {
    "create", "update", "partial_update", "destroy",
    "invite_member", "manage_member", "remove_required_skill",
    "suggest_members_view",
}


class ProjectViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in MANAGER_ONLY_ACTIONS:
            return [IsProjectManager()]
        return [permissions.IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProjectDetailSerializer
        return ProjectSerializer

    def get_queryset(self):
        base = (
            Project.objects.select_related("organization", "owner")
            .prefetch_related("memberships__user")
        )
        user = self.request.user
        if not user.is_authenticated:
            return base.none()

        if user.role in PROJECT_MANAGER_ROLES:
            return base.filter(organization=user.organization)

        # DEV / SM : uniquement les projets dont ils sont membres. Sur les
        # actions "detail" (retrieve, respond_invitation...), une
        # invitation PENDING doit aussi etre visible -- sinon un membre
        # invite ne pourrait meme pas charger le projet pour repondre a
        # sa propre invitation (il n'est pas encore membre ACCEPTED).
        statuses = [ProjectMembership.Status.ACCEPTED]
        if self.action != "list":
            statuses.append(ProjectMembership.Status.PENDING)

        return base.filter(
            memberships__user=user, memberships__status__in=statuses
        ).distinct()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        project = serializer.save(owner=request.user)

        # L'owner est automatiquement membre avec le rôle OWNER
        ProjectMembership.objects.create(
            project=project,
            user=request.user,
            role=ProjectMembership.Role.OWNER
        )

        response_serializer = self.get_serializer(project)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    # ==============================================================
    # GESTION DE L'ÉQUIPE
    # ==============================================================

    @action(detail=True, methods=["get"], url_path="members")
    def list_members(self, request, pk=None):
        project = self.get_object()
        memberships = project.memberships.select_related("user").all()
        serializer = ProjectMembershipSerializer(memberships, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="members/invite")
    def invite_member(self, request, pk=None):
        """
        Cree une invitation PENDING (pas un ajout direct) -- voir
        ProjectMembershipInviteSerializer.save(). Le membre invite doit
        l'accepter via members/<id>/respond avant d'apparaitre comme
        membre actif du projet.
        """
        project = self.get_object()
        serializer = ProjectMembershipInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = serializer.save(project=project, invited_by=request.user)

        return Response(
            ProjectMembershipSerializer(membership).data,
            status=status.HTTP_201_CREATED
        )

    @action(
        detail=True, methods=["patch", "delete"],
        url_path=r"members/(?P<membership_id>\d+)"
    )
    def manage_member(self, request, pk=None, membership_id=None):
        project = self.get_object()

        try:
            membership = project.memberships.get(pk=membership_id)
        except ProjectMembership.DoesNotExist:
            return Response(
                {"detail": "Membre introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )

        if membership.role == ProjectMembership.Role.OWNER:
            return Response(
                {"detail": "Impossible de modifier ou retirer le propriétaire du projet."},
                status=status.HTTP_403_FORBIDDEN
            )

        if request.method == "DELETE":
            membership.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        # PATCH : mise à jour du rôle
        new_role = request.data.get("role")
        if new_role not in ProjectMembership.Role.values:
            return Response(
                {"detail": "Rôle invalide."},
                status=status.HTTP_400_BAD_REQUEST
            )

        membership.role = new_role
        membership.save(update_fields=["role"])

        return Response(ProjectMembershipSerializer(membership).data)

    @action(
        detail=True, methods=["post"],
        url_path=r"members/(?P<membership_id>\d+)/respond"
    )
    def respond_invitation(self, request, pk=None, membership_id=None):
        """Le membre invite accepte ou refuse sa propre invitation PENDING."""
        project = self.get_object()

        try:
            membership = project.memberships.get(pk=membership_id)
        except ProjectMembership.DoesNotExist:
            return Response(
                {"detail": "Invitation introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.user.is_authenticated and membership.user_id != request.user.id:
            return Response(
                {"detail": "Seul le membre invité peut répondre à cette invitation."},
                status=status.HTTP_403_FORBIDDEN
            )

        if membership.status != ProjectMembership.Status.PENDING:
            return Response(
                {"detail": "Cette invitation a déjà reçu une réponse."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = ProjectMembershipRespondSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        membership = serializer.save(membership=membership)

        return Response(ProjectMembershipSerializer(membership).data)

    @action(detail=False, methods=["get"], url_path="invitations/pending")
    def pending_invitations(self, request):
        """Invitations PENDING adressées à l'utilisateur courant, tous projets confondus."""
        if not request.user.is_authenticated:
            return Response([])

        memberships = (
            ProjectMembership.objects
            .filter(user=request.user, status=ProjectMembership.Status.PENDING)
            .select_related("project", "invited_by")
        )
        serializer = ProjectMembershipSerializer(memberships, many=True)
        return Response(serializer.data)

    # ==============================================================
    # COMPETENCES REQUISES ET SUGGESTION DE MEMBRES
    # ==============================================================

    @action(detail=True, methods=["get", "post"], url_path="required-skills")
    def required_skills(self, request, pk=None):
        project = self.get_object()

        if request.method == "GET":
            skills = project.required_skills.select_related("skill").all()
            return Response(ProjectRequiredSkillSerializer(skills, many=True).data)

        if request.user.role not in PROJECT_MANAGER_ROLES:
            return Response(
                {"detail": "Seuls le Product Owner et l'administrateur peuvent modifier les compétences requises."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = ProjectRequiredSkillSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # unique_together (project, skill) : deja demandee -> mise a jour
        # plutot que de laisser l'IntegrityError remonter (et casser la
        # transaction Postgres en cours).
        required_skill, _created = ProjectRequiredSkill.objects.update_or_create(
            project=project,
            skill=serializer.validated_data["skill"],
            defaults={
                "min_level": serializer.validated_data["min_level"],
                "priority": serializer.validated_data.get("priority", ProjectRequiredSkill.Priority.MEDIUM),
            }
        )

        return Response(
            ProjectRequiredSkillSerializer(required_skill).data,
            status=status.HTTP_201_CREATED
        )

    @action(
        detail=True, methods=["delete"],
        url_path=r"required-skills/(?P<skill_id>\d+)"
    )
    def remove_required_skill(self, request, pk=None, skill_id=None):
        project = self.get_object()
        deleted, _ = ProjectRequiredSkill.objects.filter(
            project=project, skill_id=skill_id
        ).delete()
        if not deleted:
            return Response(
                {"detail": "Compétence requise introuvable."},
                status=status.HTTP_404_NOT_FOUND
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get"], url_path="suggest-members")
    def suggest_members_view(self, request, pk=None):
        """
        Classe les membres de l'organisation pas encore sur le projet
        par pertinence vis-à-vis des compétences requises (section
        required-skills). Ne modifie rien : c'est au Product Owner
        d'inviter explicitement un candidat suggéré via members/invite.
        """
        project = self.get_object()
        results = suggest_members(project)
        return Response(MemberSuggestionSerializer(results, many=True).data)