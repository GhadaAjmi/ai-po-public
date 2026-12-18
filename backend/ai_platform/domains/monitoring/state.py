# ai_platform/domains/monitoring/state.py
"""
State du domaine Monitoring -- CHAMPS A PLAT, jamais imbriques.

Flux (chaine sequentielle, fail-fast a chaque etape) :

capture_context -> kpi -> adoption -> risk_monitoring -> END
"""

from typing import Any, Optional, TypedDict


class MonitoringState(TypedDict, total=False):
    # ------------------------------------------------------------
    # Contexte d'execution -- fourni par l'appelant (vue Django)
    # ------------------------------------------------------------
    organization_id: str
    project_id: str
    project_name: str

    # ------------------------------------------------------------
    # Entrees -- metriques REELLES calculees en amont (jamais par le
    # LLM), plus contexte Discovery/Requirements/Backlog optionnel
    # ------------------------------------------------------------
    real_metrics: Optional[dict[str, Any]]
    real_feedback: Optional[dict[str, Any]]              # feedback_insights[], review_retro_meetings[]
    opportunities: Optional[list[dict[str, Any]]]
    product_vision: Optional[dict[str, Any]]
    dependencies: Optional[list[dict[str, Any]]]

    # ------------------------------------------------------------
    # Declenchement -- contexte additionnel propre a Monitoring, non
    # exclusif (prompt et/ou document(s) et/ou reunion(s))
    # ------------------------------------------------------------
    trigger_prompt: Optional[str]
    trigger_document_ids: Optional[list[str]]
    trigger_meeting_ids: Optional[list[str]]

    intake_brief: Optional[str]
    intake_sources: Optional[list[str]]

    # ------------------------------------------------------------
    # Sorties des 3 agents, dans l'ordre de la chaine
    # ------------------------------------------------------------
    kpis: Optional[list[dict[str, Any]]]
    adoption_rate_estimate: Optional[str]
    adoption_blockers: Optional[list[str]]
    adoption_recommendations: Optional[list[str]]
    risks: Optional[list[dict[str, Any]]]

    status: str
    error: Optional[str]
