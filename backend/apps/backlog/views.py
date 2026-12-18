from django.utils import timezone
from rest_framework import permissions, viewsets, status as http_status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.accounts.permissions import IsProjectManager
from apps.backlog.serializers import *

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

class EpicViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing Epics.
    """
    permission_classes = [permissions.AllowAny]
    #permission_classes = [permissions.IsAuthenticated]

    queryset = (
        Epic.objects
        .select_related("project")
        .prefetch_related("user_stories")
    )

    def get_serializer_class(self):

        if self.action == "retrieve":
            return EpicDetailSerializer

        return EpicSerializer

    def get_queryset(self):

        queryset = self.queryset

        project = self.request.query_params.get("project")

        if project:
            queryset = queryset.filter(project_id=project)

        return queryset

class UserStoryViewSet(ModelViewSet):
    permission_classes = [permissions.AllowAny]
    queryset = UserStory.objects.select_related("epic", "assignee").prefetch_related(
        "acceptance_criteria", "labels", "outgoing_dependencies", "incoming_dependencies"
    )

    serializer_class = UserStorySerializer

    def get_serializer_class(self):
        if self.action == "retrieve":
            return UserStoryDetailSerializer
        return UserStorySerializer

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_fields = [
        "status",
        "priority",
        "epic",
        "assignee",
    ]

    search_fields = [
        "title",
        "description",
        "i_want",
    ]

    ordering_fields = [
        "business_value",
        "story_points",
        "created_at",
    ]

    def get_queryset(self):

        queryset = self.queryset

        project = self.request.query_params.get("project")

        if project:
            queryset = queryset.filter(epic__project_id=project)

        return queryset


class AcceptanceCriteriaViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing Acceptance Criteria.
    """

   # permission_classes = [permissions.IsAuthenticated]
    permission_classes = [permissions.AllowAny]
    queryset = (
        AcceptanceCriteria.objects
        .select_related("user_story")
    )

    serializer_class = AcceptanceCriteriaSerializer

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_fields = [
        "user_story",
        "status",
    ]

    search_fields = [
        "description",
    ]

    ordering_fields = [
        "order",
        "created_at",
    ]

class UatScenarioViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing UAT (User Acceptance Testing) scenarios.
    """

    permission_classes = [permissions.AllowAny]
    queryset = (
        UatScenario.objects
        .select_related("user_story", "tested_by")
    )

    serializer_class = UatScenarioSerializer

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]

    filterset_fields = [
        "user_story",
        "status",
    ]

    ordering_fields = [
        "created_at",
    ]

    def get_permissions(self):
        # Valider un test (mark-result) est reserve a PO/ADMIN ; la
        # consultation des scenarios reste ouverte comme avant.
        if self.action == "mark_result":
            return [IsProjectManager()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        queryset = self.queryset

        project = self.request.query_params.get("project")
        if project:
            queryset = queryset.filter(user_story__epic__project_id=project)

        return queryset

    @action(detail=True, methods=["patch"], url_path="mark-result")
    def mark_result(self, request, pk=None):
        """
        Enregistre le resultat (PASSED/FAILED) d'un scenario UAT, en
        tracant qui l'a teste et quand -- separe d'un simple PATCH
        generique pour toujours fixer tested_by/tested_at ensemble.
        """
        scenario = self.get_object()
        new_status = request.data.get("status")

        if new_status not in (UatScenario.Status.PASSED, UatScenario.Status.FAILED, UatScenario.Status.PENDING):
            return Response(
                {"detail": "status doit etre PENDING, PASSED ou FAILED."},
                status=http_status.HTTP_400_BAD_REQUEST,
            )

        scenario.status = new_status
        scenario.tested_by = request.user if request.user.is_authenticated else None
        scenario.tested_at = timezone.now()
        scenario.save(update_fields=["status", "tested_by", "tested_at", "updated_at"])

        return Response(UatScenarioSerializer(scenario).data)

class StoryDependencyViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing User Story dependencies.
    """

   # permission_classes = [permissions.IsAuthenticated]
    permission_classes = [permissions.AllowAny]
    queryset = (
        StoryDependency.objects
        .select_related(
            "source_story",
            "target_story",
        )
    )

    serializer_class = StoryDependencySerializer

    filter_backends = [
        DjangoFilterBackend,
        OrderingFilter,
    ]

    filterset_fields = [
        "source_story",
        "target_story",
        "dependency_type",
    ]

    ordering_fields = [
        "created_at",
    ]

class StoryLabelViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing Story Labels.
    """

    #permission_classes = [permissions.IsAuthenticated]
    permission_classes = [permissions.AllowAny]
    queryset = StoryLabel.objects.all()

    serializer_class = StoryLabelSerializer

    filter_backends = [
        SearchFilter,
        OrderingFilter,
    ]

    search_fields = [
        "name",
    ]

    ordering_fields = [
        "name",
    ]