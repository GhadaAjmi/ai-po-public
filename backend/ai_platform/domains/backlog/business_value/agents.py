# ai_platform/domains/backlog/business_value/agents.py
"""
Business Value Agent. Premier maillon de Backlog : estime la valeur
metier de chaque User Story issue de Requirements, ancree dans les
opportunites Discovery quand elles sont disponibles.
"""

from ai_platform.domains.backlog.business_value.schemas import BusinessValueResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Business Value Agent d'un assistant Product Owner. A partir "
    "des User Stories fournies et, si disponibles, des opportunites "
    "produit dont elles sont issues, estime pour chaque story une valeur "
    "metier (business_value, de 0 a 100) reflet de l'impact utilisateur "
    "et business, avec une courte justification. Le champ story_title "
    "DOIT correspondre EXACTEMENT au titre d'une des stories fournies."
)


def _build_context(state: dict) -> str:
    user_stories = state.get("user_stories") or []
    opportunities = state.get("opportunities") or []
    context_brief = state.get("intake_brief") or ""

    parts = [f"--- User Stories ---\n{user_stories}"]
    if opportunities:
        parts.append(f"--- Opportunites produit (Discovery) ---\n{opportunities}")
    if context_brief:
        parts.append(f"--- Contexte additionnel (Backlog) ---\n{context_brief}")

    return "\n\n".join(parts)


def run_business_value_agent(state: dict) -> BusinessValueResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), BusinessValueResult)
