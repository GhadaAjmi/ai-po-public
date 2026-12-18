# ai_platform/domains/monitoring/graph_nodes.py
"""
Noeuds de la chaine Monitoring. Fail-fast a chaque etape, meme logique
que Requirements/Backlog/Delivery.
"""

from typing import Any, Dict

from ai_platform.shared.context_service import IntakeSourceError, combine_sources

from ai_platform.domains.monitoring.adoption.agents import run_adoption_agent
from ai_platform.domains.monitoring.kpi.agents import run_kpi_agent
from ai_platform.domains.monitoring.kpi.service import fetch_project_metrics, fetch_real_feedback
from ai_platform.domains.monitoring.risk_monitoring.agents import run_risk_monitoring_agent


def capture_context_node(state: Dict[str, Any]) -> Dict[str, Any]:
    prompt = state.get("trigger_prompt") or ""
    document_ids = state.get("trigger_document_ids") or []
    meeting_ids = state.get("trigger_meeting_ids") or []

    # Les metriques reelles (calculees a partir de la DB) comptent
    # comme source valide a elles seules.
    real_metrics = fetch_project_metrics(state["project_id"])
    # Feedback + Sprint Review/Retro deja captures en reunion --
    # recupere automatiquement, sans que le PO ait besoin de
    # selectionner ces reunions a la main a chaque lancement.
    real_feedback = fetch_real_feedback(state["project_id"])

    if not real_metrics.get("total_stories") and not prompt and not document_ids and not meeting_ids:
        return {"error": "Erreur contexte Monitoring : aucune story livree ni source additionnelle fournie."}

    result: Dict[str, Any] = {"real_metrics": real_metrics, "real_feedback": real_feedback}

    if not prompt and not document_ids and not meeting_ids:
        result.update({"intake_brief": "", "intake_sources": []})
        return result

    try:
        brief, sources = combine_sources(
            "Monitoring", prompt=prompt, document_ids=document_ids, meeting_ids=meeting_ids
        )
    except IntakeSourceError as exc:
        return {"error": f"Erreur contexte Monitoring : {exc}"}

    result.update({"intake_brief": brief, "intake_sources": sources})
    return result


def kpi_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_kpi_agent(state)
        return {"kpis": [k.model_dump() for k in result.kpis]}
    except Exception as exc:
        return {"error": f"Erreur KPI Agent : {exc}"}


def adoption_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_adoption_agent(state)
        return {
            "adoption_rate_estimate": result.adoption_rate_estimate,
            "adoption_blockers": result.adoption_blockers,
            "adoption_recommendations": result.adoption_recommendations,
        }
    except Exception as exc:
        return {"error": f"Erreur Adoption Agent : {exc}"}


def risk_monitoring_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_risk_monitoring_agent(state)
        return {"risks": [r.model_dump() for r in result.risks], "status": "COMPLETED"}
    except Exception as exc:
        return {"error": f"Erreur Risk Monitoring Agent : {exc}"}
