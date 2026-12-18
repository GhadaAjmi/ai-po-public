# ai_platform/domains/discovery/intake/node.py
"""
Noeud d'intake : combine prompt et/ou document(s) et/ou reunion(s) en
un brief textuel unique, via le service partage
ai_platform.shared.context_service (reutilise par Requirements).
"""

from typing import Any, Dict

from ai_platform.shared.context_service import IntakeSourceError, combine_sources


def capture_intake_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        brief, sources = combine_sources(
            "Discovery",
            prompt=state.get("trigger_prompt") or "",
            document_ids=state.get("trigger_document_ids") or [],
            meeting_ids=state.get("trigger_meeting_ids") or [],
        )
    except IntakeSourceError as exc:
        return {"error": f"Erreur intake Discovery : {exc}"}

    return {
        "intake_brief": brief,
        "intake_sources": sources,
    }
