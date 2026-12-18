# ai_platform/domains/backlog/prioritization/agents.py
"""
Prioritization Agent. Combine la valeur metier (Business Value Agent)
et les dependances (Dependency Analysis Agent) pour etablir la
priorite et l'ordre final du backlog -- une story bloquante passe
avant une autre meme si sa valeur seule est plus faible.
"""

from ai_platform.domains.backlog.prioritization.schemas import PrioritizationResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Prioritization Agent d'un assistant Product Owner. A partir "
    "des User Stories, de leurs scores de valeur metier et des "
    "dependances entre elles, etablis la priorite (LOW, MEDIUM, HIGH, "
    "CRITICAL) et l'ordre final du backlog. Une story qui BLOCKS "
    "d'autres stories doit passer avant elles dans l'ordre, meme si sa "
    "valeur seule est plus faible. Le champ story_title DOIT "
    "correspondre EXACTEMENT a un titre fourni."
)


def _build_context(state: dict) -> str:
    user_stories = state.get("user_stories") or []
    business_value_scores = state.get("business_value_scores") or []
    dependencies = state.get("dependencies") or []

    return (
        f"--- User Stories ---\n{user_stories}\n\n"
        f"--- Scores de valeur metier ---\n{business_value_scores}\n\n"
        f"--- Dependances ---\n{dependencies}"
    )


def run_prioritization_agent(state: dict) -> PrioritizationResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), PrioritizationResult)
