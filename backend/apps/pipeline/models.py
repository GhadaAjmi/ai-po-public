from django.db import models

from apps.projects.models import Project


class PipelineRun(models.Model):
    """
    Trace une execution d'une phase du pipeline IA (Discovery,
    Requirements, Backlog, Delivery, Monitoring) pour un projet, avec
    son resultat brut et son statut de validation humaine.
    """

    class Phase(models.TextChoices):
        DISCOVERY = "DISCOVERY", "Discovery"
        REQUIREMENTS = "REQUIREMENTS", "Requirements"
        BACKLOG = "BACKLOG", "Backlog"
        DELIVERY = "DELIVERY", "Delivery"
        MONITORING = "MONITORING", "Monitoring"

    class Status(models.TextChoices):
        PENDING = "PENDING", "En attente"
        RUNNING = "RUNNING", "En cours"
        COMPLETED = "COMPLETED", "Terminé"
        FAILED = "FAILED", "Échec"
        VALIDATED = "VALIDATED", "Validé"

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="pipeline_runs"
    )

    phase = models.CharField(
        max_length=20,
        choices=Phase.choices
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    output = models.JSONField(
        null=True,
        blank=True
    )

    error = models.TextField(
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    validated_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["project", "phase"]),
        ]

    def __str__(self):
        return f"{self.project_id} - {self.phase} - {self.status}"
