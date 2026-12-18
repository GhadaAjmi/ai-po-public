# ai_platform/domains/delivery/graph_nodes.py
"""
Noeuds de la chaine Delivery. Fail-fast a chaque etape, meme logique
que Requirements/Backlog.
"""

from typing import Any, Dict

from ai_platform.shared.context_service import IntakeSourceError, combine_sources

from ai_platform.domains.delivery.sprint_planning.agents import run_sprint_planning_agent
from ai_platform.domains.delivery.task_assignment.agents import run_task_assignment_agent
from ai_platform.domains.delivery.uat.agents import run_uat_agent


def capture_context_node(state: Dict[str, Any]) -> Dict[str, Any]:
    prioritized_backlog = state.get("prioritized_backlog") or []
    prompt = state.get("trigger_prompt") or ""
    document_ids = state.get("trigger_document_ids") or []
    meeting_ids = state.get("trigger_meeting_ids") or []

    # Le backlog priorise de Backlog compte comme source valide a lui
    # seul : pas besoin de prompt/document/reunion additionnel pour
    # demarrer Delivery.
    if not prioritized_backlog and not prompt and not document_ids and not meeting_ids:
        return {"error": "Erreur contexte Delivery : aucun backlog priorise ni source additionnelle fournie."}

    if not prompt and not document_ids and not meeting_ids:
        return {"intake_brief": "", "intake_sources": []}

    try:
        brief, sources = combine_sources(
            "Delivery", prompt=prompt, document_ids=document_ids, meeting_ids=meeting_ids
        )
    except IntakeSourceError as exc:
        return {"error": f"Erreur contexte Delivery : {exc}"}

    return {"intake_brief": brief, "intake_sources": sources}


def sprint_planning_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_sprint_planning_agent(state)
        return {"sprints": [s.model_dump() for s in result.sprints]}
    except Exception as exc:
        return {"error": f"Erreur Sprint Planning Agent : {exc}"}


def task_assignment_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_task_assignment_agent(state)
        return {"task_assignments": [a.model_dump() for a in result.assignments]}
    except Exception as exc:
        return {"error": f"Erreur Task Assignment Agent : {exc}"}


def uat_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_uat_agent(state)
        return {"uat_scenarios": [s.model_dump() for s in result.scenarios], "status": "COMPLETED"}
    except Exception as exc:
        return {"error": f"Erreur UAT Agent : {exc}"}
