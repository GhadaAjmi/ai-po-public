# ai_platform/domains/monitoring/kpi/agents.py
"""
KPI Agent. Premier maillon de Monitoring : met en forme des metriques
REELLES (calculees en amont par fetch_project_metrics, jamais par le
LLM) en indicateurs presentables avec une courte lecture de tendance.
"""

from ai_platform.domains.monitoring.kpi.schemas import KpiResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le KPI Agent d'un assistant Product Owner. On te fournit des "
    "metriques REELLES deja calculees (nombre de stories, taux de "
    "completion, points realises, velocite moyenne, statut de "
    "release). Ton role est UNIQUEMENT de les mettre en forme en une "
    "liste d'indicateurs cles (name, value, trend) : reprends les "
    "valeurs fournies EXACTEMENT, n'en invente aucune, n'en modifie "
    "aucune. Le champ trend est une courte lecture qualitative (en "
    "hausse, stable, a surveiller) basee sur les chiffres fournis."
)


def _build_context(state: dict) -> str:
    metrics = state.get("real_metrics") or {}
    return f"--- Metriques reelles du projet ---\n{metrics}"


def run_kpi_agent(state: dict) -> KpiResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), KpiResult)
