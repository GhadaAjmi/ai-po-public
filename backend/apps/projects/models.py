from django.db import models
from django.conf import settings

from apps.organizations.models import Organization
from apps.skills.models import Skill, UserSkill


class Project(models.Model):
    """
    Represents a product/project managed by the AI Multi-Agent Product Owner Assistant.

    A Project is the central business entity of the application.
    Every Discovery activity, Requirement, Backlog item,
    Sprint, Meeting, KPI and AI workflow belongs to a Project.
    """

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        ARCHIVED = "ARCHIVED", "Archived"

    class Methodology(models.TextChoices):
        SCRUM = "SCRUM", "Scrum"
        KANBAN = "KANBAN", "Kanban"
        SAFE = "SAFE", "SAFe"

    class ProductType(models.TextChoices):
        WEB = "WEB", "Web Application"
        MOBILE = "MOBILE", "Mobile Application"
        API = "API", "API"
        DESKTOP = "DESKTOP", "Desktop Application"
        AI = "AI", "AI Application"
        SAAS = "SAAS", "Software as a Service"
        OTHER = "OTHER", "Other"
    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="projects"
    )

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="owned_projects"
    )

    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        related_name="projects",
        through="ProjectMembership",
        through_fields=("project", "user"),
        blank=True
    )

    name = models.CharField(
        max_length=255
    )

    description = models.TextField( blank=True  )

    vision = models.TextField(
        blank=True,
        help_text="Long-term product vision."
    )

    business_goal = models.TextField(
        blank=True,
        help_text="Main business objective of the project."
    )

    methodology = models.CharField(
        max_length=20,
        choices=Methodology.choices,
        default=Methodology.SCRUM
    )

    product_type = models.CharField(
        max_length=20,
        choices=ProductType.choices,
        default=ProductType.WEB
    )

    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT
    )

    start_date = models.DateField(
        null=True,
        blank=True
    )

    end_date = models.DateField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-updated_at"]
        verbose_name = "Project"
        verbose_name_plural = "Projects"

        indexes = [
            models.Index(fields=["organization"]),
            models.Index(fields=["owner"]),
            models.Index(fields=["status"]),
            models.Index(fields=["priority"]),
            models.Index(fields=["methodology"]),
            models.Index(fields=["product_type"]),
        ]

    def __str__(self):
        return self.name


class ProjectMembership(models.Model):
    """
    Table intermédiaire entre Project et User.
    Permet d'associer un rôle métier à chaque membre d'un projet.
    """

    class Role(models.TextChoices):
        OWNER = "OWNER", "Owner"
        ADMIN = "ADMIN", "Admin"
        PRODUCT_OWNER = "PRODUCT_OWNER", "Product Owner"
        DEVELOPER = "DEVELOPER", "Developer"
        STAKEHOLDER = "STAKEHOLDER", "Stakeholder"
        VIEWER = "VIEWER", "Viewer"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        ACCEPTED = "ACCEPTED", "Accepted"
        DECLINED = "DECLINED", "Declined"

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="memberships"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="project_memberships"
    )

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.DEVELOPER
    )

    # PENDING pour une invitation envoyee par suggest-members/invite, en
    # attente de reponse du membre. ACCEPTED par defaut pour ne pas
    # affecter les lignes existantes ni la creation directe (owner a la
    # creation du projet).
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACCEPTED
    )

    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sent_invitations"
    )

    responded_at = models.DateTimeField(null=True, blank=True)

    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("project", "user")
        ordering = ["-joined_at"]
        verbose_name = "Project Membership"
        verbose_name_plural = "Project Memberships"

    def __str__(self):
        return f"{self.user} @ {self.project} ({self.role})"


class ProjectRequiredSkill(models.Model):
    """
    Competence attendue sur un projet, utilisee par le moteur de
    suggestion de membres (apps.projects.member_suggestion) pour
    classer les membres de l'organisation pas encore sur le projet.
    """

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="required_skills"
    )

    skill = models.ForeignKey(
        Skill,
        on_delete=models.CASCADE,
        related_name="required_by_projects"
    )

    min_level = models.CharField(
        max_length=20,
        choices=UserSkill.Level.choices,
        default=UserSkill.Level.INTERMEDIATE
    )

    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("project", "skill")
        ordering = ["-priority", "skill__name"]
        verbose_name = "Project Required Skill"
        verbose_name_plural = "Project Required Skills"

    def __str__(self):
        return f"{self.project.name} needs {self.skill.name} ({self.min_level})"