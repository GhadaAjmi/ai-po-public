# ai_platform/domains/delivery/task_assignment/agents.py
"""
Task Assignment Agent. Propose un assigne par story du sprint, en
croisant les competences de l'equipe (apps.skills) et leur charge de
travail actuelle (stories deja assignees et non terminees). Suggestion
seulement -- validee par le PO comme le reste du pipeline, jamais
assignee automatiquement sans validation.
"""

from ai_platform.domains.delivery.task_assignment.schemas import TaskAssignmentResult
from ai_platform.domains.delivery.task_assignment.service import fetch_team_context
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Task Assignment Agent d'un assistant Product Owner. A "
    "partir des stories du sprint et de l'equipe projet fournie "
    "(nom, competences avec niveau, charge actuelle en stories/points "
    "deja assignes), propose pour chaque story la personne la plus "
    "adaptee : privilegie la correspondance de competence, puis "
    "equilibre la charge (evite de surcharger une personne deja tres "
    "occupee si une autre a une competence equivalente et moins de "
    "charge). Justifie chaque choix. Le champ suggested_assignee DOIT "
    "correspondre EXACTEMENT a un nom fourni dans l'equipe. Si "
    "l'equipe est vide, ne propose aucune assignation."
)


def _flatten_sprint_stories(sprints: list) -> list:
    stories = []
    for sprint in sprints or []:
        for story in sprint.get("stories", []):
            stories.append(story)
    return stories


def _build_context(sprints: list, team: list, intake_brief: str) -> str:
    parts = [
        f"--- Stories du sprint ---\n{_flatten_sprint_stories(sprints)}",
        f"--- Equipe projet ---\n{team}",
    ]
    if intake_brief:
        parts.append(f"--- Contexte additionnel (Delivery) ---\n{intake_brief}")
    return "\n\n".join(parts)


def run_task_assignment_agent(state: dict) -> TaskAssignmentResult:
    team = fetch_team_context(state["project_id"])
    if not team:
        return TaskAssignmentResult(assignments=[])

    context = _build_context(state.get("sprints") or [], team, state.get("intake_brief") or "")
    return extract_structured(SYSTEM_PROMPT, context, TaskAssignmentResult)
