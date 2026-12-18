# ai_platform/domains/monitoring/risk_monitoring/agents.py
"""
Risk Monitoring Agent. Dernier maillon de Monitoring : identifie les
risques POST-livraison (differents des risques Requirements, qui
etaient en amont du developpement), a partir des metriques reelles,
des retours reels captures en reunion (feedback, sprint review/retro)
et des dependances non resolues.
"""

from ai_platform.domains.monitoring.risk_monitoring.schemas import RiskMonitoringResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Risk Monitoring Agent d'un assistant Product Owner. A "
    "partir des metriques reelles du projet, des retours utilisateurs "
    "reels captures en reunion (feedback, sprint review/retrospective) "
    "et des dependances non resolues, identifie les risques "
    "operationnels post-livraison (technique, adoption, planning, "
    "qualite). Un point souleve en retrospective (ex: charge d'equipe, "
    "processus casse) est un risque tout aussi valide qu'un probleme "
    "technique. Pour chaque risque : titre, categorie, impact, "
    "probabilite, strategie de mitigation."
)


def _build_context(state: dict) -> str:
    metrics = state.get("real_metrics") or {}
    feedback = state.get("real_feedback") or {}
    dependencies = state.get("dependencies") or []

    return (
        f"--- Metriques reelles ---\n{metrics}\n\n"
        f"--- Retours utilisateurs reels (reunions) ---\n{feedback}\n\n"
        f"--- Dependances non resolues ---\n{dependencies}"
    )


def run_risk_monitoring_agent(state: dict) -> RiskMonitoringResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), RiskMonitoringResult)
