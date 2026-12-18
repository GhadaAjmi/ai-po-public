# ai_platform/domains/requirements/user_story/agents.py
"""
User Story Agent. Deroule chaque exigence metier en une ou plusieurs
User Stories au format standard.
"""

from ai_platform.domains.requirements.user_story.schemas import UserStoryGenerationResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le User Story Agent d'un assistant Product Owner. A partir des "
    "exigences metier fournies, redige pour chacune une ou plusieurs User "
    "Stories. Pour chaque story : un titre COURT et descriptif (quelques "
    "mots, PAS une phrase complete), puis le detail dans trois champs "
    "separes au format 'En tant que ...' (as_a), 'je veux ...' (i_want), "
    "'afin de ...' (so_that) -- ces trois champs, remplis systematiquement "
    "et jamais laisses vides, portent la phrase complete, pas le titre. "
    "Le champ requirement_title de chaque story DOIT correspondre "
    "EXACTEMENT au titre d'une des exigences fournies. Ne traite que les "
    "exigences fournies, n'en invente pas de nouvelles."
)


def _build_context(state: dict) -> str:
    requirements = state.get("business_requirements") or []
    context_brief = state.get("intake_brief") or ""

    parts = [f"--- Exigences metier ---\n{requirements}"]
    if context_brief:
        parts.append(f"--- Contexte additionnel (Requirements) ---\n{context_brief}")

    return "\n\n".join(parts)


def run_user_story_agent(state: dict) -> UserStoryGenerationResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), UserStoryGenerationResult)
