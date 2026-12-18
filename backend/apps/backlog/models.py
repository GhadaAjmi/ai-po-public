from django.db import models
from apps.accounts.models import User
from apps.projects.models import Project


class Epic(models.Model):
    """
    Represents a high-level business capability.

    An Epic groups multiple User Stories and represents
    a major functional objective of the product.
    """

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        READY = "READY", "Ready"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        DONE = "DONE", "Done"
        ARCHIVED = "ARCHIVED", "Archived"

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="epics"
    )

    title = models.CharField(
        max_length=255
    )

    description = models.TextField(
        blank=True
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT
    )

    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM
    )

    business_value = models.PositiveIntegerField(
        default=0,
        help_text="Business value assigned manually or calculated by AI."
    )

    order = models.PositiveIntegerField(
        default=0,
        help_text="Display order inside the project backlog."
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = [
            "order",
            "-business_value",
            "-created_at",
        ]

        verbose_name = "Epic"
        verbose_name_plural = "Epics"

        indexes = [
            models.Index(fields=["project"]),
            models.Index(fields=["status"]),
            models.Index(fields=["priority"]),
            models.Index(fields=["business_value"]),
        ]

    def __str__(self):
        return self.title

class StoryLabel(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True
    )

    color = models.CharField(
        max_length=7,
        default="#1976D2"
    )

    def __str__(self):
        return self.name
class UserStory(models.Model):
    """
    Represents a Scrum User Story.

    A User Story is the smallest functional unit
    planned inside a Sprint.
    """

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        READY = "READY", "Ready"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        BLOCKED = "BLOCKED", "Blocked"
        DONE = "DONE", "Done"

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    epic = models.ForeignKey(
        Epic,
        on_delete=models.CASCADE,
        related_name="user_stories"
    )

    assignee = models.ForeignKey(
       User,
        on_delete=models.SET_NULL,
        related_name="assigned_user_stories",
        null=True,
        blank=True
    )

    title = models.CharField(
        max_length=255
    )

    description = models.TextField(
        blank=True
    )

    as_a = models.CharField(
        max_length=255,
        help_text="As a..."
    )

    i_want = models.TextField(
        help_text="I want..."
    )

    so_that = models.TextField(
        help_text="So that..."
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT
    )

    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM
    )

    story_points = models.PositiveIntegerField(
        default=0
    )

    business_value = models.PositiveIntegerField(
        default=0
    )

    order = models.PositiveIntegerField(
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )
    labels = models.ManyToManyField(
        StoryLabel,
        blank=True,
        related_name="user_stories"
    )
    class Meta:
        ordering = [
            "order",
            "-business_value",
            "-created_at"
        ]

        verbose_name = "User Story"
        verbose_name_plural = "User Stories"

        indexes = [
            models.Index(fields=["epic"]),
            models.Index(fields=["status"]),
            models.Index(fields=["priority"]),
            models.Index(fields=["assignee"]),
            models.Index(fields=["business_value"]),
        ]

    def __str__(self):
        return self.title

class AcceptanceCriteria(models.Model):
    """
    Represents an acceptance criterion of a User Story.

    A User Story can have multiple acceptance criteria
    used for validation and testing.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    user_story = models.ForeignKey(
        UserStory,
        on_delete=models.CASCADE,
        related_name="acceptance_criteria"
    )

    description = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    order = models.PositiveIntegerField(
        default=0,
        help_text="Display order."
    )


    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = [
            "order",
            "created_at"
        ]

        verbose_name = "Acceptance Criteria"
        verbose_name_plural = "Acceptance Criteria"

        indexes = [
            models.Index(fields=["user_story"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"AC #{self.pk} - {self.user_story.title}"

class UatScenario(models.Model):
    """
    Scenario de test de recette (UAT) genere par le Delivery Agent
    (ai_platform.domains.delivery.uat), rattache a la User Story qu'il
    verifie. Persiste au meme moment que les autres sorties de Delivery
    (persist_delivery_output), pour permettre un suivi reel
    (Passe/Echoue) plutot que de rester une liste JSON figee dans
    PipelineRun.output.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "En attente"
        PASSED = "PASSED", "Reussi"
        FAILED = "FAILED", "Echoue"

    user_story = models.ForeignKey(
        UserStory,
        on_delete=models.CASCADE,
        related_name="uat_scenarios"
    )

    scenario = models.TextField()

    steps = models.JSONField(
        default=list,
        blank=True,
        help_text="Liste ordonnee des etapes du scenario."
    )

    expected_result = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    tested_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        related_name="tested_uat_scenarios",
        null=True,
        blank=True
    )

    tested_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name = "UAT Scenario"
        verbose_name_plural = "UAT Scenarios"

        indexes = [
            models.Index(fields=["user_story"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"UAT #{self.pk} - {self.user_story.title}"

class StoryDependency(models.Model):
    """
    Represents a dependency between two User Stories.

    Example:

    Story B depends on Story A.
    """

    class DependencyType(models.TextChoices):
        BLOCKS = "BLOCKS", "Blocks"
        DEPENDS_ON = "DEPENDS_ON", "Depends On"
        RELATES_TO = "RELATES_TO", "Relates To"

    source_story = models.ForeignKey(
        UserStory,
        on_delete=models.CASCADE,
        related_name="outgoing_dependencies"
    )

    target_story = models.ForeignKey(
        UserStory,
        on_delete=models.CASCADE,
        related_name="incoming_dependencies"
    )

    dependency_type = models.CharField(
        max_length=20,
        choices=DependencyType.choices,
        default=DependencyType.DEPENDS_ON
    )

    description = models.TextField(
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        verbose_name = "Story Dependency"
        verbose_name_plural = "Story Dependencies"

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "source_story",
                    "target_story"
                ],
                name="unique_story_dependency"
            )
        ]

        indexes = [
            models.Index(fields=["source_story"]),
            models.Index(fields=["target_story"]),
            models.Index(fields=["dependency_type"]),
        ]

    def __str__(self):
        return (
            f"{self.source_story.title} "
            f"{self.dependency_type} "
            f"{self.target_story.title}"
        )

