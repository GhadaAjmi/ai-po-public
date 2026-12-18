# ai_platform/domains/requirements/acceptance_criteria/agents.py
"""
Acceptance Criteria Agent. Derniere etape de la chaine Vision -> Exigences
-> Stories : produit les criteres d'acceptation verifiables de chaque
User Story.
"""

from ai_platform.domains.requirements.acceptance_criteria.schemas import (
    AcceptanceCriteriaGenerationResult,
)
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es l'Acceptance Criteria Agent d'un assistant Product Owner. A "
    "partir des User Stories fournies, redige pour chacune 2 a 4 "
    "criteres d'acceptation concrets et verifiables. Le champ "
    "story_title de chaque critere DOIT correspondre EXACTEMENT au "
    "titre d'une des stories fournies. Ne traite que les stories "
    "fournies."
)


def _build_context(state: dict) -> str:
    user_stories = state.get("user_stories") or []
    return f"--- User Stories ---\n{user_stories}"


def run_acceptance_criteria_agent(state: dict) -> AcceptanceCriteriaGenerationResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), AcceptanceCriteriaGenerationResult)
