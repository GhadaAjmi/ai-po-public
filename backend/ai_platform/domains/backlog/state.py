# ai_platform/domains/backlog/state.py
"""
State du domaine Backlog -- CHAMPS A PLAT, jamais imbriques.

Flux (chaine sequentielle, fail-fast a chaque etape) :

capture_context -> business_value -> dependency_analysis
                 -> prioritization -> roadmap -> END
"""

from typing import Any, Optional, TypedDict


class BacklogState(TypedDict, total=False):
    # ------------------------------------------------------------
    # Contexte d'execution -- fourni par l'appelant (vue Django)
    # ------------------------------------------------------------
    organization_id: str
    project_id: str
    project_name: str

    # ------------------------------------------------------------
    # Entree -- User Stories produites par Requirements, seule source
    # structuree obligatoire. Opportunites Discovery optionnelles,
    # utilisees par le Business Value Agent pour ancrer son estimation.
    # ------------------------------------------------------------
    user_stories: Optional[list[dict[str, Any]]]
    opportunities: Optional[list[dict[str, Any]]]

    # ------------------------------------------------------------
    # Declenchement -- contexte additionnel propre a Backlog, non
    # exclusif (prompt et/ou document(s) et/ou reunion(s)), independant
    # de ce qui avait ete choisi pour Discovery/Requirements.
    # ------------------------------------------------------------
    trigger_prompt: Optional[str]
    trigger_document_ids: Optional[list[str]]
    trigger_meeting_ids: Optional[list[str]]

    intake_brief: Optional[str]
    intake_sources: Optional[list[str]]

    # ------------------------------------------------------------
    # Sorties des 4 agents, dans l'ordre de la chaine
    # ------------------------------------------------------------
    business_value_scores: Optional[list[dict[str, Any]]]   # story_title, business_value, rationale
    dependencies: Optional[list[dict[str, Any]]]             # source_title, target_title, dependency_type, description
    prioritized_backlog: Optional[list[dict[str, Any]]]      # story_title, priority, order, rationale
    roadmap_milestones: Optional[list[dict[str, Any]]]       # title, description, target_order, story_titles

    status: str
    error: Optional[str]
