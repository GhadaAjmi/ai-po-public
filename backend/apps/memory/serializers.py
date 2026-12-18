"""
Serializers for Memory App
"""

from rest_framework import serializers

from .models import (
    Conversation,
    Message,
    KnowledgeEntry
)


# =====================================================
# Message Serializer
# =====================================================

class MessageSerializer(serializers.ModelSerializer):

    class Meta:
        model = Message

        fields = [
            'id',
            'conversation',
            'role',
            'content',
            'agent_used',
            'metadata',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'created_at'
        ]


# =====================================================
# Nested Message Serializer
# =====================================================

class MessageNestedSerializer(serializers.ModelSerializer):

    class Meta:
        model = Message

        fields = [
            'id',
            'role',
            'content',
            'agent_used',
            'created_at'
        ]


# =====================================================
# Conversation Serializer
# =====================================================

class ConversationSerializer(serializers.ModelSerializer):

    messages = MessageNestedSerializer(
        many=True,
        read_only=True
    )

    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    project_name = serializers.CharField(
        source='project.name',
        read_only=True
    )

    message_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation

        fields = [
            'id',
            'project',
            'project_name',
            'user',
            'username',
            'session_id',
            'messages',
            'message_count',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at'
        ]

    def get_message_count(self, obj):
        return obj.messages.count()


# =====================================================
# Conversation Create Serializer
# =====================================================

class ConversationCreateSerializer(
        serializers.ModelSerializer):

    class Meta:
        model = Conversation

        fields = [
            'project',
            'user',
            'session_id'
        ]


# =====================================================
# Knowledge Entry Serializer
# =====================================================

class KnowledgeEntrySerializer(
        serializers.ModelSerializer):

    project_name = serializers.CharField(
        source='project.name',
        read_only=True
    )

    class Meta:
        model = KnowledgeEntry

        fields = [
            'id',
            'project',
            'project_name',
            'entry_type',
            'title',
            'content',
            'source',
            'vector_id',
            'metadata',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'created_at'
        ]


# =====================================================
# Knowledge Create Serializer
# =====================================================

class KnowledgeCreateSerializer(
        serializers.ModelSerializer):

    class Meta:
        model = KnowledgeEntry

        fields = [
            'project',
            'entry_type',
            'title',
            'content',
            'source',
            'metadata'
        ]


# =====================================================
# Chat Request Serializer
# =====================================================

class ChatRequestSerializer(
        serializers.Serializer):

    message = serializers.CharField()

    project_id = serializers.IntegerField(
        required=False
    )

    session_id = serializers.CharField(
        required=False
    )


# =====================================================
# Chat Response Serializer
# =====================================================

class ChatResponseSerializer(
        serializers.Serializer):

    response = serializers.CharField()

    agent_used = serializers.CharField()

    session_id = serializers.CharField()

    metadata = serializers.JSONField()


# =====================================================
# RAG Search Serializer
# =====================================================

class SearchSerializer(
        serializers.Serializer):

    query = serializers.CharField()

    top_k = serializers.IntegerField(
        default=5,
        min_value=1,
        max_value=20
    )


# =====================================================
# Memory Statistics Serializer
# =====================================================

class MemoryStatsSerializer(
        serializers.Serializer):

    total_conversations = serializers.IntegerField()

    total_messages = serializers.IntegerField()

    total_knowledge = serializers.IntegerField()

    total_documents = serializers.IntegerField()