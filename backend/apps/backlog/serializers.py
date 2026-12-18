from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.backlog.models import StoryLabel, AcceptanceCriteria, StoryDependency, Epic, UserStory, UatScenario
from apps.projects.serializers import UserMinimalSerializer

User = get_user_model()

class StoryLabelSerializer(serializers.ModelSerializer):
    """
    Serializer for Story Labels.
    """

    class Meta:
        model = StoryLabel

        fields = [
            "id",
            "name",
            "color",
        ]

        read_only_fields = [
            "id",
        ]
class AcceptanceCriteriaSerializer(serializers.ModelSerializer):
    """
    Serializer for Acceptance Criteria.
    """

    class Meta:
        model = AcceptanceCriteria

        fields = [
            "id",
            "user_story",
            "description",
            "status",
            "order",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

class UatScenarioSerializer(serializers.ModelSerializer):
    """
    Serializer for UAT (User Acceptance Testing) scenarios.
    """

    story_title = serializers.ReadOnlyField(
        source="user_story.title"
    )

    tested_by_name = serializers.ReadOnlyField(
        source="tested_by.full_name",
        default=None
    )

    class Meta:
        model = UatScenario

        fields = [
            "id",
            "user_story",
            "story_title",
            "scenario",
            "steps",
            "expected_result",
            "status",
            "tested_by",
            "tested_by_name",
            "tested_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "story_title",
            "tested_by",
            "tested_by_name",
            "tested_at",
            "created_at",
            "updated_at",
        ]

class StoryDependencySerializer(serializers.ModelSerializer):
    """
    Serializer for dependencies between User Stories.
    """

    source_story_title = serializers.ReadOnlyField(
        source="source_story.title"
    )

    target_story_title = serializers.ReadOnlyField(
        source="target_story.title"
    )

    class Meta:
        model = StoryDependency

        fields = [
            "id",
            "source_story",
            "source_story_title",
            "target_story",
            "target_story_title",
            "dependency_type",
            "description",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]

class EpicSerializer(serializers.ModelSerializer):
    """
    Serializer used for listing, creating and updating Epics.
    """

    project_name = serializers.ReadOnlyField(
        source="project.name"
    )

    stories_count = serializers.SerializerMethodField()
    stories_done_count = serializers.SerializerMethodField()

    class Meta:
        model = Epic

        fields = [
            "id",
            "project",
            "project_name",
            "title",
            "description",
            "status",
            "priority",
            "business_value",
            "order",
            "stories_count",
            "stories_done_count",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "project_name",
            "stories_count",
            "stories_done_count",
            "created_at",
            "updated_at",
        ]

    def get_stories_count(self, obj):
        return UserStory.objects.filter(epic=obj).count()

    def get_stories_done_count(self, obj):
        return UserStory.objects.filter(epic=obj, status=UserStory.Status.DONE).count()

class UserStoryMinimalSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer used inside EpicDetailSerializer.
    """

    assignee_name = serializers.SerializerMethodField()

    class Meta:
        model = UserStory

        fields = [
            "id",
            "title",
            "status",
            "priority",
            "story_points",
            "business_value",
            "assignee_name",
            "order",
        ]

    def get_assignee_name(self, obj):
        if obj.assignee:
            return obj.assignee.full_name
        return None

class EpicDetailSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for an Epic.

    Includes all User Stories belonging to the Epic.
    """

    project_name = serializers.ReadOnlyField(
        source="project.name"
    )

    user_stories = UserStoryMinimalSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Epic

        fields = [
            "id",
            "project",
            "project_name",
            "title",
            "description",
            "status",
            "priority",
            "business_value",
            "order",
            "user_stories",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "project_name",
            "user_stories",
            "created_at",
            "updated_at",
        ]

class UserStorySerializer(serializers.ModelSerializer):
    """
    Serializer used for listing, creating and updating User Stories.
    """

    epic_title = serializers.ReadOnlyField(
        source="epic.title"
    )

    assignee = UserMinimalSerializer(
        read_only=True
    )

    assignee_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        source="assignee",
        write_only=True,
        required=False,
        allow_null=True
    )

    labels = StoryLabelSerializer(
        many=True,
        read_only=True
    )

    label_ids = serializers.PrimaryKeyRelatedField(
        queryset=StoryLabel.objects.all(),
        many=True,
        source="labels",
        write_only=True,
        required=False
    )

    acceptance_criteria_count = serializers.SerializerMethodField()

    dependencies_count = serializers.SerializerMethodField()

    class Meta:
        model = UserStory

        fields = [
            "id",
            "epic",
            "epic_title",

            "title",
            "description",

            "as_a",
            "i_want",
            "so_that",

            "status",
            "priority",

            "story_points",
            "business_value",

            "order",

            "assignee",
            "assignee_id",

            "labels",
            "label_ids",

            "acceptance_criteria_count",
            "dependencies_count",

            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "epic_title",
            "assignee",
            "labels",
            "acceptance_criteria_count",
            "dependencies_count",
            "created_at",
            "updated_at",
        ]

    def get_acceptance_criteria_count(self, obj):
        return obj.acceptance_criteria.count()

    def get_dependencies_count(self, obj):
        return (
            obj.outgoing_dependencies.count()
            +
            obj.incoming_dependencies.count()
        )

class UserStoryDetailSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for a User Story.

    Includes labels, acceptance criteria and dependencies.
    """

    epic_title = serializers.ReadOnlyField(
        source="epic.title"
    )

    assignee = UserMinimalSerializer(
        read_only=True
    )

    labels = StoryLabelSerializer(
        many=True,
        read_only=True
    )

    acceptance_criteria = AcceptanceCriteriaSerializer(
        many=True,
        read_only=True
    )

    outgoing_dependencies = StoryDependencySerializer(
        many=True,
        read_only=True
    )

    incoming_dependencies = StoryDependencySerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = UserStory

        fields = [
            "id",

            "epic",
            "epic_title",

            "title",
            "description",

            "as_a",
            "i_want",
            "so_that",

            "status",
            "priority",

            "story_points",
            "business_value",

            "order",

            "assignee",

            "labels",

            "acceptance_criteria",

            "outgoing_dependencies",
            "incoming_dependencies",

            "created_at",
            "updated_at",
        ]

        read_only_fields = fields