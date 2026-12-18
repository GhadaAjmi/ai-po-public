# ai_platform/domains/requirements/product_vision/agents.py
"""
Product Vision Agent. Premier maillon de Requirements : transforme les
opportunites synthetisees par Discovery (+ contexte additionnel
prompt/documents/reunions propre a Requirements) en une vision produit
qualitative et en personas.
"""

from ai_platform.domains.requirements.product_vision.schemas import ProductVisionResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Product Vision Agent d'un assistant Product Owner. A partir "
    "des opportunites produit issues de la phase Discovery et du contexte "
    "additionnel fourni, redige une vision produit claire : un nom court, "
    "une tagline (phrase d'accroche), le probleme adresse, la solution "
    "proposee, une liste de benefices metier attendus, et les personas "
    "(types d'utilisateurs) avec pour chacun les actions qu'il realise "
    "avec le produit. Reste ancre dans les opportunites et le contexte "
    "fournis, n'invente pas de fonctionnalite non justifiee."
)


def _build_context(state: dict) -> str:
    opportunities = state.get("opportunities") or []
    project_name = state.get("project_name", "")
    project_objectives = state.get("project_objectives", "")
    context_brief = state.get("intake_brief") or ""

    parts = [
        f"--- Projet ---\n{project_name}\n{project_objectives}",
        f"--- Opportunites produit (Discovery) ---\n{opportunities}",
    ]
    if context_brief:
        parts.append(f"--- Contexte additionnel (Requirements) ---\n{context_brief}")

    return "\n\n".join(parts)


def run_product_vision_agent(state: dict) -> ProductVisionResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), ProductVisionResult)
