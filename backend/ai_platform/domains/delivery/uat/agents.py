# ai_platform/domains/delivery/uat/agents.py
"""
UAT Agent (User Acceptance Testing). Traduit les User Stories et leurs
criteres d'acceptation (Requirements) en scenarios de test utilisables
par les parties prenantes avant la livraison.
"""

from ai_platform.domains.delivery.uat.schemas import UatResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le UAT Agent (User Acceptance Testing) d'un assistant "
    "Product Owner. A partir des User Stories, de leurs criteres "
    "d'acceptation et du plan de sprint fournis, redige pour chaque "
    "story un scenario de test d'acceptation : une description du "
    "scenario, les etapes a suivre, et le resultat attendu. Le champ "
    "story_title DOIT correspondre EXACTEMENT a un titre fourni. "
    "Priorise les stories du premier sprint si un plan de sprint est "
    "fourni."
)


def _build_context(state: dict) -> str:
    user_stories = state.get("user_stories") or []
    acceptance_criteria = state.get("acceptance_criteria") or []
    sprints = state.get("sprints") or []
    intake_brief = state.get("intake_brief") or ""

    parts = [
        f"--- User Stories ---\n{user_stories}",
        f"--- Criteres d'acceptation ---\n{acceptance_criteria}",
        f"--- Plan de sprint ---\n{sprints}",
    ]
    if intake_brief:
        parts.append(f"--- Contexte additionnel (Delivery) ---\n{intake_brief}")

    return "\n\n".join(parts)


def run_uat_agent(state: dict) -> UatResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), UatResult)
