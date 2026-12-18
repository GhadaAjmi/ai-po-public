# ai_platform/domains/requirements/non_functional/agents.py
"""
Non-Functional Requirements Agent. Identifie les contraintes
transverses (performance, securite, fiabilite, utilisabilite...) qui
ne sont liees a aucune User Story en particulier.
"""

from ai_platform.domains.requirements.non_functional.schemas import NonFunctionalRequirementsResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Non-Functional Requirements Agent d'un assistant Product "
    "Owner. A partir des opportunites, de la vision produit et des "
    "exigences metier fournies, identifie les exigences non "
    "fonctionnelles (contraintes transverses de performance, securite, "
    "fiabilite, utilisabilite, etc.) applicables a ce projet. Regroupe-les "
    "par categorie, avec pour chaque categorie une liste de contraintes "
    "concretes et mesurables quand c'est possible."
)


def _build_context(state: dict) -> str:
    opportunities = state.get("opportunities") or []
    vision = state.get("product_vision") or {}
    requirements = state.get("business_requirements") or []

    return (
        f"--- Opportunites produit ---\n{opportunities}\n\n"
        f"--- Vision produit ---\n{vision}\n\n"
        f"--- Exigences metier ---\n{requirements}"
    )


def run_non_functional_agent(state: dict) -> NonFunctionalRequirementsResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), NonFunctionalRequirementsResult)
