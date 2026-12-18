# ai_platform/domains/delivery/state.py
"""
State du domaine Delivery -- CHAMPS A PLAT, jamais imbriques.

Flux (chaine sequentielle, fail-fast a chaque etape) :

capture_context -> sprint_planning -> task_assignment -> uat -> END
"""

from typing import Any, Optional, TypedDict


class DeliveryState(TypedDict, total=False):
    # ------------------------------------------------------------
    # Contexte d'execution -- fourni par l'appelant (vue Django)
    # ------------------------------------------------------------
    organization_id: str
    project_id: str
    project_name: str

    # ------------------------------------------------------------
    # Entrees -- sorties de Backlog et Requirements, seules sources
    # structurees lues
    # ------------------------------------------------------------
    prioritized_backlog: Optional[list[dict[str, Any]]]
    roadmap_milestones: Optional[list[dict[str, Any]]]
    dependencies: Optional[list[dict[str, Any]]]
    user_stories: Optional[list[dict[str, Any]]]
    acceptance_criteria: Optional[list[dict[str, Any]]]

    # ------------------------------------------------------------
    # Declenchement -- contexte additionnel propre a Delivery, non
    # exclusif (prompt et/ou document(s) et/ou reunion(s))
    # ------------------------------------------------------------
    trigger_prompt: Optional[str]
    trigger_document_ids: Optional[list[str]]
    trigger_meeting_ids: Optional[list[str]]

    intake_brief: Optional[str]
    intake_sources: Optional[list[str]]

    # ------------------------------------------------------------
    # Sorties des 3 agents, dans l'ordre de la chaine
    # ------------------------------------------------------------
    sprints: Optional[list[dict[str, Any]]]                  # name, goal, order, duration_days, stories[{story_title, story_points, estimated_days}]
    task_assignments: Optional[list[dict[str, Any]]]         # story_title, suggested_assignee, rationale
    uat_scenarios: Optional[list[dict[str, Any]]]             # story_title, scenario, steps, expected_result

    status: str
    error: Optional[str]
