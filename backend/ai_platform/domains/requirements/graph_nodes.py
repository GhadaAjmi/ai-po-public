# ai_platform/domains/requirements/graph_nodes.py
"""
Noeuds de la chaine Requirements. Fail-fast a chaque etape : contrairement
a Discovery (voc/market en parallele, degradation gracieuse), chaque
agent ici depend directement de la sortie du precedent -- un echec doit
arreter le graphe plutot que de laisser passer un state incomplet vers
l'agent suivant.
"""

from typing import Any, Dict

from ai_platform.shared.context_service import IntakeSourceError, combine_sources

from ai_platform.domains.requirements.acceptance_criteria.agents import run_acceptance_criteria_agent
from ai_platform.domains.requirements.business_requirements.agents import run_business_requirements_agent
from ai_platform.domains.requirements.non_functional.agents import run_non_functional_agent
from ai_platform.domains.requirements.product_vision.agents import run_product_vision_agent
from ai_platform.domains.requirements.risk.agents import run_risk_analysis_agent
from ai_platform.domains.requirements.user_story.agents import run_user_story_agent


def capture_context_node(state: Dict[str, Any]) -> Dict[str, Any]:
    opportunities = state.get("opportunities") or []
    prompt = state.get("trigger_prompt") or ""
    document_ids = state.get("trigger_document_ids") or []
    meeting_ids = state.get("trigger_meeting_ids") or []

    # Les opportunites de Discovery comptent comme source valide a elles
    # seules : pas besoin de prompt/document/reunion additionnel pour
    # demarrer Requirements.
    if not opportunities and not prompt and not document_ids and not meeting_ids:
        return {"error": "Erreur contexte Requirements : aucune opportunite Discovery ni source additionnelle fournie."}

    if not prompt and not document_ids and not meeting_ids:
        return {"intake_brief": "", "intake_sources": []}

    try:
        brief, sources = combine_sources(
            "Requirements", prompt=prompt, document_ids=document_ids, meeting_ids=meeting_ids
        )
    except IntakeSourceError as exc:
        return {"error": f"Erreur contexte Requirements : {exc}"}

    return {"intake_brief": brief, "intake_sources": sources}


def product_vision_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_product_vision_agent(state)
        return {"product_vision": result.model_dump()}
    except Exception as exc:
        return {"error": f"Erreur Product Vision Agent : {exc}"}


def business_requirements_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_business_requirements_agent(state)
        return {"business_requirements": [r.model_dump() for r in result.requirements]}
    except Exception as exc:
        return {"error": f"Erreur Business Requirements Agent : {exc}"}


def user_story_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_user_story_agent(state)
        return {"user_stories": [s.model_dump() for s in result.user_stories]}
    except Exception as exc:
        return {"error": f"Erreur User Story Agent : {exc}"}


def acceptance_criteria_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_acceptance_criteria_agent(state)
        return {"acceptance_criteria": [c.model_dump() for c in result.acceptance_criteria]}
    except Exception as exc:
        return {"error": f"Erreur Acceptance Criteria Agent : {exc}"}


def non_functional_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_non_functional_agent(state)
        return {"non_functional_requirements": [c.model_dump() for c in result.categories]}
    except Exception as exc:
        return {"error": f"Erreur Non-Functional Requirements Agent : {exc}"}


def risk_analysis_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_risk_analysis_agent(state)
        return {"risks": [r.model_dump() for r in result.risks], "status": "COMPLETED"}
    except Exception as exc:
        return {"error": f"Erreur Risk Analysis Agent : {exc}"}
