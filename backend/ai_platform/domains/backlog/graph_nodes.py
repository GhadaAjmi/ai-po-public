# ai_platform/domains/backlog/graph_nodes.py
"""
Noeuds de la chaine Backlog. Fail-fast a chaque etape, meme logique que
Requirements : chaque agent depend directement de la sortie du
precedent.
"""

from typing import Any, Dict

from ai_platform.shared.context_service import IntakeSourceError, combine_sources

from ai_platform.domains.backlog.business_value.agents import run_business_value_agent
from ai_platform.domains.backlog.dependency_analysis.agents import run_dependency_analysis_agent
from ai_platform.domains.backlog.prioritization.agents import run_prioritization_agent
from ai_platform.domains.backlog.roadmap.agents import run_roadmap_agent


def capture_context_node(state: Dict[str, Any]) -> Dict[str, Any]:
    user_stories = state.get("user_stories") or []
    prompt = state.get("trigger_prompt") or ""
    document_ids = state.get("trigger_document_ids") or []
    meeting_ids = state.get("trigger_meeting_ids") or []

    # Les User Stories de Requirements comptent comme source valide a
    # elles seules : pas besoin de prompt/document/reunion additionnel
    # pour demarrer Backlog.
    if not user_stories and not prompt and not document_ids and not meeting_ids:
        return {"error": "Erreur contexte Backlog : aucune User Story Requirements ni source additionnelle fournie."}

    if not prompt and not document_ids and not meeting_ids:
        return {"intake_brief": "", "intake_sources": []}

    try:
        brief, sources = combine_sources(
            "Backlog", prompt=prompt, document_ids=document_ids, meeting_ids=meeting_ids
        )
    except IntakeSourceError as exc:
        return {"error": f"Erreur contexte Backlog : {exc}"}

    return {"intake_brief": brief, "intake_sources": sources}


def business_value_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_business_value_agent(state)
        return {"business_value_scores": [s.model_dump() for s in result.scores]}
    except Exception as exc:
        return {"error": f"Erreur Business Value Agent : {exc}"}


def dependency_analysis_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_dependency_analysis_agent(state)
        return {"dependencies": [d.model_dump() for d in result.dependencies]}
    except Exception as exc:
        return {"error": f"Erreur Dependency Analysis Agent : {exc}"}


def prioritization_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_prioritization_agent(state)
        return {"prioritized_backlog": [p.model_dump() for p in result.prioritized_stories]}
    except Exception as exc:
        return {"error": f"Erreur Prioritization Agent : {exc}"}


def roadmap_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_roadmap_agent(state)
        return {"roadmap_milestones": [m.model_dump() for m in result.milestones], "status": "COMPLETED"}
    except Exception as exc:
        return {"error": f"Erreur Roadmap Agent : {exc}"}
