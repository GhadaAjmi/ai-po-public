"""
Chat projet — endpoint RAG (Retrieval-Augmented Generation).

Combine l'historique de conversation (prive par utilisateur, apps.memory
models) avec le contexte vectoriel indexe par apps.pipeline.memory_indexing
et apps.meetings.memory_indexing (ai_platform.capabilities.memory) pour
repondre a des questions sur l'historique du projet (choix faits,
justifications, decisions de reunion, etc.).
"""

from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ai_platform.capabilities.memory import service as memory_service
from ai_platform.shared.llm_client import LLMChatError, chat_completion

from apps.projects.models import Project

from .models import Conversation, Message
from .serializers import ChatRequestSerializer, ConversationSerializer

DEFAULT_SESSION_ID = "default"
HISTORY_LIMIT = 20
RETRIEVAL_N_RESULTS = 12

# Regroupe les ~23 kinds techniques (voir apps.pipeline.memory_indexing,
# apps.meetings.memory_indexing, apps.documents.tasks) en categories
# lisibles, alignees sur les 5 phases IA + reunions + documents.
KIND_GROUPS: dict[str, tuple[str, str]] = {
    "opportunity": ("discovery", "Discovery"),
    "voc_opportunity": ("discovery", "Discovery"),
    "market_trend": ("discovery", "Discovery"),
    "market_competitor": ("discovery", "Discovery"),
    "product_vision": ("requirements", "Requirements"),
    "business_requirement": ("requirements", "Requirements"),
    "user_story": ("requirements", "Requirements"),
    "acceptance_criterion": ("requirements", "Requirements"),
    "non_functional_requirement": ("requirements", "Requirements"),
    "requirements_risk": ("requirements", "Requirements"),
    "business_value": ("backlog", "Backlog"),
    "prioritization": ("backlog", "Backlog"),
    "dependency": ("backlog", "Backlog"),
    "roadmap_milestone": ("backlog", "Backlog"),
    "sprint": ("delivery", "Delivery"),
    "task_assignment": ("delivery", "Delivery"),
    "adoption": ("monitoring", "Monitoring"),
    "adoption_blocker": ("monitoring", "Monitoring"),
    "monitoring_risk": ("monitoring", "Monitoring"),
    "meeting_summary": ("meetings", "Réunions"),
    "meeting_decision": ("meetings", "Réunions"),
    "meeting_insight": ("meetings", "Réunions"),
    "document_chunk": ("documents", "Documents"),
}

SYSTEM_PROMPT_TEMPLATE = """Tu es l'assistant IA du projet "{project_name}". Tu aides l'equipe \
a comprendre l'historique du projet : les choix faits a chaque phase (Discovery, Requirements, \
Backlog, Delivery, Monitoring), leurs justifications ("pourquoi ce choix"), et les decisions \
prises en reunion.

Reponds UNIQUEMENT a partir du contexte ci-dessous, extrait de l'historique reel du projet. \
Si le contexte ne contient pas l'information demandee, dis clairement que tu ne trouves pas \
cette information dans l'historique du projet, plutot que d'inventer une reponse. Reponds en \
francais, de maniere concise et concrete.

--- CONTEXTE DU PROJET ---
{context}
--- FIN DU CONTEXTE ---"""


def _build_context_block(results) -> str:
    if not results:
        return "(Aucune information indexee pour ce projet pour le moment.)"
    return "\n\n".join(f"- {r.text}" for r in results)


class MemoryStatsView(APIView):
    """
    GET : etat REEL de la memoire vectorielle d'un projet -- total
    d'entrees indexees, repartition par categorie, echantillon
    d'entrees recentes. Aucune donnee inventee : tout vient d'une
    lecture directe de la collection ChromaDB (list_context), pas d'une
    recherche semantique ni d'un appel LLM.
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        project_id = request.query_params.get("project")
        if not project_id:
            return Response({"detail": "Le parametre 'project' est requis."}, status=status.HTTP_400_BAD_REQUEST)

        project = get_object_or_404(Project, pk=project_id)

        try:
            entries = memory_service.list_context(
                organization_id=str(project.organization_id),
                where={"project_id": str(project.id)},
            )
        except memory_service.MemoryServiceError:
            entries = []

        group_counts: dict[str, dict] = {}
        for entry in entries:
            kind = entry.metadata.get("kind", "autre")
            group_key, group_label = KIND_GROUPS.get(kind, ("autre", "Autre"))
            if group_key not in group_counts:
                group_counts[group_key] = {"group": group_key, "label": group_label, "count": 0}
            group_counts[group_key]["count"] += 1

        breakdown = sorted(group_counts.values(), key=lambda g: g["count"], reverse=True)

        recent_entries = [
            {
                "doc_id": e.doc_id,
                "kind": e.metadata.get("kind", "autre"),
                "group": KIND_GROUPS.get(e.metadata.get("kind", ""), ("autre", "Autre"))[0],
                "text": e.text,
            }
            for e in entries[-30:][::-1]
        ]

        return Response({
            "total": len(entries),
            "breakdown": breakdown,
            "recent_entries": recent_entries,
        })


class ChatView(APIView):
    """POST : envoyer un message au chat projet (RAG). GET : charger l'historique."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not request.user.is_authenticated:
            return Response({"detail": "Authentification requise."}, status=status.HTTP_401_UNAUTHORIZED)

        project_id = request.query_params.get("project")
        if not project_id:
            return Response({"detail": "Le parametre 'project' est requis."}, status=status.HTTP_400_BAD_REQUEST)

        session_id = request.query_params.get("session_id", DEFAULT_SESSION_ID)

        conversation = Conversation.objects.filter(
            project_id=project_id, user=request.user, session_id=session_id,
        ).first()

        if not conversation:
            return Response({"id": None, "messages": []})

        return Response(ConversationSerializer(conversation).data)

    def post(self, request):
        if not request.user.is_authenticated:
            return Response({"detail": "Authentification requise."}, status=status.HTTP_401_UNAUTHORIZED)

        input_serializer = ChatRequestSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)

        project_id = input_serializer.validated_data.get("project_id")
        message_text = input_serializer.validated_data["message"]
        session_id = input_serializer.validated_data.get("session_id") or DEFAULT_SESSION_ID

        if not project_id:
            return Response({"detail": "'project_id' est requis."}, status=status.HTTP_400_BAD_REQUEST)

        project = get_object_or_404(Project, pk=project_id)

        conversation, _ = Conversation.objects.get_or_create(
            project=project, user=request.user, session_id=session_id,
        )

        Message.objects.create(conversation=conversation, role=Message.Role.USER, content=message_text)

        history = list(
            conversation.messages.exclude(role=Message.Role.SYSTEM).order_by("-created_at")[:HISTORY_LIMIT]
        )
        history.reverse()

        try:
            retrieved = memory_service.query_context(
                organization_id=str(project.organization_id),
                query=message_text,
                n_results=RETRIEVAL_N_RESULTS,
                where={"project_id": str(project.id)},
            )
        except memory_service.MemoryServiceError:
            retrieved = []

        system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
            project_name=project.name,
            context=_build_context_block(retrieved),
        )

        chat_messages = [{"role": m.role, "content": m.content} for m in history]

        try:
            reply_text = chat_completion(system_prompt=system_prompt, messages=chat_messages)
        except LLMChatError as exc:
            reply_text = f"Desole, je n'ai pas pu generer de reponse ({exc})."

        sources = [
            {"kind": r.metadata.get("kind") or r.metadata.get("source"), "text": r.text}
            for r in retrieved
        ]

        assistant_message = Message.objects.create(
            conversation=conversation,
            role=Message.Role.ASSISTANT,
            content=reply_text,
            agent_used="chat_assistant",
            metadata={"sources": sources},
        )

        conversation.save(update_fields=["updated_at"])

        return Response({
            "response": assistant_message.content,
            "agent_used": assistant_message.agent_used,
            "session_id": session_id,
            "metadata": assistant_message.metadata,
        })
