"""
Memory Models — Persistent AI memory
"""

from django.db import models
from apps.projects.models import Project
from django.conf import settings


class Conversation(models.Model):
    """Chat conversation history with the AI."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='conversations', null=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='conversations')
    session_id = models.CharField(max_length=100, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self) -> str:
        return f"Conv {self.session_id} ({self.user})"


class Message(models.Model):
    """A single message in a conversation."""

    class Role(models.TextChoices):
        USER = 'user', 'Utilisateur'
        ASSISTANT = 'assistant', 'Assistant IA'
        SYSTEM = 'system', 'Système'

    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=10, choices=Role.choices)
    content = models.TextField()
    agent_used = models.CharField(max_length=50, blank=True)
    metadata = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self) -> str:
        return f"[{self.role}] {self.content[:50]}"


class KnowledgeEntry(models.Model):
    """A piece of knowledge stored in long-term memory."""

    class EntryType(models.TextChoices):
        DECISION = 'DECISION', 'Décision'
        REQUIREMENT = 'REQUIREMENT', 'Besoin'
        STORY = 'STORY', 'User Story'
        MEETING_NOTE = 'MEETING_NOTE', 'Note de réunion'
        DOCUMENT = 'DOCUMENT', 'Document'

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='knowledge')
    entry_type = models.CharField(max_length=20, choices=EntryType.choices)
    title = models.CharField(max_length=500)
    content = models.TextField()
    source = models.CharField(max_length=200, blank=True)
    vector_id = models.CharField(max_length=100, blank=True, help_text="ChromaDB document ID")
    metadata = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Knowledge Entry'

    def __str__(self) -> str:
        return f"[{self.entry_type}] {self.title[:50]}"