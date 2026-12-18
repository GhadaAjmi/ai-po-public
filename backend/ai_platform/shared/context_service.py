# ai_platform/shared/context_service.py
"""
Pont vers apps.documents et apps.meetings, partage par tous les
domaines de l'orchestrateur Product Owner qui acceptent un intake
combinable (prompt et/ou document(s) et/ou reunion(s)). Seul point de
contact entre l'ai_platform et l'ORM Django pour recuperer le contenu
brut d'une source.
"""

from typing import List, Tuple


class IntakeSourceError(Exception):
    """Levee lorsque la source d'intake (document/reunion) est introuvable ou vide."""


def fetch_document_content(document_id: str) -> str:
    from apps.documents.models import Document

    try:
        doc = Document.objects.get(id=document_id)
    except (Document.DoesNotExist, ValueError, TypeError):
        raise IntakeSourceError(f"Document introuvable : {document_id!r}")

    if not doc.extracted_text:
        raise IntakeSourceError(
            f"Document {document_id!r} n'a pas encore de texte extrait "
            "(indexation pas terminee ou echouee)."
        )

    return doc.extracted_text


def fetch_meeting_brief(meeting_id: str) -> str:
    from apps.meetings.models import Meeting, MeetingSummary

    try:
        meeting = Meeting.objects.select_related("summary").get(id=meeting_id)
    except (Meeting.DoesNotExist, ValueError, TypeError):
        raise IntakeSourceError(f"Reunion introuvable : {meeting_id!r}")

    try:
        summary = meeting.summary
    except MeetingSummary.DoesNotExist:
        raise IntakeSourceError(
            f"Reunion {meeting_id!r} n'a pas encore de resume "
            "(analyse pas terminee)."
        )

    insights = meeting.insights.values_list("title", "description")
    parts = [summary.executive_summary]
    parts += [f"{title}: {description}" for title, description in insights]

    return "\n".join(parts)


def combine_sources(
    domain_label: str,
    prompt: str = "",
    document_ids: List[str] = None,
    meeting_ids: List[str] = None,
) -> Tuple[str, List[str]]:
    """
    Combine prompt et/ou document(s) et/ou reunion(s) en un seul brief
    textuel, non exclusif. Degradation gracieuse : une source
    individuelle indisponible (document/reunion introuvable) est notee
    dans le brief mais ne bloque pas les autres sources. Leve
    IntakeSourceError seulement si aucune source n'est fournie, ou si
    toutes les sources fournies se revelent indisponibles.
    """
    prompt = (prompt or "").strip()
    document_ids = document_ids or []
    meeting_ids = meeting_ids or []

    if not prompt and not document_ids and not meeting_ids:
        raise IntakeSourceError(
            f"Aucune source fournie pour {domain_label} (prompt, document(s) ou reunion(s))."
        )

    parts = []
    sources = []

    if prompt:
        parts.append(f"--- Prompt ---\n{prompt}")
        sources.append("PROMPT")

    for document_id in document_ids:
        try:
            content = fetch_document_content(document_id)
        except (IntakeSourceError, NotImplementedError) as exc:
            parts.append(f"--- Document {document_id} indisponible : {exc} ---")
            continue
        parts.append(f"--- Document {document_id} ---\n{content}")
        sources.append(f"DOCUMENT:{document_id}")

    for meeting_id in meeting_ids:
        try:
            brief = fetch_meeting_brief(meeting_id)
        except (IntakeSourceError, NotImplementedError) as exc:
            parts.append(f"--- Reunion {meeting_id} indisponible : {exc} ---")
            continue
        parts.append(f"--- Reunion {meeting_id} ---\n{brief}")
        sources.append(f"MEETING:{meeting_id}")

    if not sources:
        raise IntakeSourceError(f"Toutes les sources fournies pour {domain_label} sont indisponibles.")

    return "\n\n".join(parts), sources
