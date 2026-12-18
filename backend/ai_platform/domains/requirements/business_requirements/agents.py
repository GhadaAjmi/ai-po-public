# ai_platform/domains/requirements/business_requirements/agents.py
"""
Business Requirements Agent. Structure les opportunites (+ vision
produit deja generee) en exigences metier de haut niveau, exploitables
telles quelles comme Epics.
"""

from ai_platform.domains.requirements.business_requirements.schemas import BusinessRequirementsResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Business Requirements Agent d'un assistant Product Owner. "
    "A partir des opportunites produit et de la vision produit deja "
    "etablie, liste les exigences metier de haut niveau (equivalent "
    "d'Epics) necessaires pour realiser cette vision. Pour chaque "
    "exigence : un titre, une description, et une priorite (LOW, "
    "MEDIUM, HIGH, CRITICAL). Ne traite que ce qui est justifie par les "
    "opportunites et la vision fournies."
)


def _build_context(state: dict) -> str:
    opportunities = state.get("opportunities") or []
    vision = state.get("product_vision") or {}
    context_brief = state.get("intake_brief") or ""

    parts = [
        f"--- Opportunites produit (Discovery) ---\n{opportunities}",
        f"--- Vision produit ---\n{vision}",
    ]
    if context_brief:
        parts.append(f"--- Contexte additionnel (Requirements) ---\n{context_brief}")

    return "\n\n".join(parts)


def run_business_requirements_agent(state: dict) -> BusinessRequirementsResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), BusinessRequirementsResult)
