from rest_framework import serializers

from apps.documents.models import Document
from apps.meetings.models import Meeting
from apps.pipeline.models import PipelineRun
from apps.projects.models import Project


class PipelineRunSerializer(serializers.ModelSerializer):
    class Meta:
        model = PipelineRun
        fields = [
            "id",
            "project",
            "phase",
            "status",
            "output",
            "error",
            "created_at",
            "updated_at",
            "validated_at",
        ]
        read_only_fields = [
            "id", "status", "output", "error",
            "created_at", "updated_at", "validated_at",
        ]


class PipelineRunCreateSerializer(serializers.Serializer):
    """
    project/phase sont communs aux 5 phases (DISCOVERY/REQUIREMENTS/
    BACKLOG/DELIVERY/MONITORING). prompt/documents/meetings sont
    combinables librement (non exclusifs) pour chacune : un prompt
    et/ou un ou plusieurs documents et/ou une ou plusieurs reunions
    peuvent etre fournis ensemble. Si aucun n'est fourni pour DISCOVERY,
    la vue retombe sur la vision/l'objectif du projet (comportement
    historique du stepper generique).
    """
    project = serializers.PrimaryKeyRelatedField(queryset=Project.objects.all())
    phase = serializers.ChoiceField(choices=PipelineRun.Phase.choices)

    prompt = serializers.CharField(required=False, allow_blank=True)
    documents = serializers.PrimaryKeyRelatedField(
        queryset=Document.objects.all(), many=True, required=False
    )
    meetings = serializers.PrimaryKeyRelatedField(
        queryset=Meeting.objects.all(), many=True, required=False
    )
