# ai_platform/domains/monitoring/adoption/agents.py
"""
Adoption Agent. Projette l'adoption probable du produit livre, a partir
de ce qui a ete effectivement livre (metriques reelles) et de la
vision/des opportunites d'origine. Aucune donnee d'usage/analytics
reelle n'existe dans cette application, MAIS des retours utilisateurs
reels existent quand ils ont ete mentionnes en reunion (insights
categorises FEEDBACK, reunions Sprint Review/Retro) : quand ils sont
disponibles, l'estimation doit s'appuyer dessus en priorite plutot que
sur une pure projection.
"""

from ai_platform.domains.monitoring.adoption.schemas import AdoptionResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es l'Adoption Agent d'un assistant Product Owner. Aucune "
    "donnee d'analytics produit n'est disponible -- mais si des "
    "retours utilisateurs reels ont ete captures en reunion "
    "(feedback_insights, review_retro_meetings), appuie-toi dessus en "
    "PRIORITE : ce sont de vrais retours, pas une invention. S'ils sont "
    "absents ou insuffisants, PROJETTE qualitativement l'adoption "
    "probable a partir de ce qui a reellement ete livre (metriques), "
    "des opportunites/problemes d'origine (Discovery) et de la vision "
    "produit (Requirements). adoption_rate_estimate doit rester "
    "clairement qualitatif (ex: 'probablement faible tant que X n'est "
    "pas livre', pas un pourcentage precis invente). Identifie les "
    "blocages a l'adoption et des recommandations concretes."
)


def _build_context(state: dict) -> str:
    metrics = state.get("real_metrics") or {}
    feedback = state.get("real_feedback") or {}
    opportunities = state.get("opportunities") or []
    product_vision = state.get("product_vision") or {}

    return (
        f"--- Metriques reelles ---\n{metrics}\n\n"
        f"--- Retours utilisateurs reels (reunions) ---\n{feedback}\n\n"
        f"--- Opportunites d'origine (Discovery) ---\n{opportunities}\n\n"
        f"--- Vision produit ---\n{product_vision}"
    )


def run_adoption_agent(state: dict) -> AdoptionResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), AdoptionResult)
