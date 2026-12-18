# ai_platform/domains/requirements/state.py
"""
State du domaine Requirements -- CHAMPS A PLAT, jamais imbriques (sauf
product_vision, qui reste un seul objet coherent plutot que d'etre
eclate en 5 champs).

Flux (chaine sequentielle, fail-fast a chaque etape -- contrairement a
Discovery, chaque agent depend directement de la sortie du precedent,
une degradation partielle n'a pas de sens ici) :

capture_context -> product_vision -> business_requirements
                 -> user_story -> acceptance_criteria
                 -> non_functional_requirements -> risk_analysis -> END
"""

from typing import Any, Optional, TypedDict


class RequirementsState(TypedDict, total=False):
    # ------------------------------------------------------------
    # Contexte d'execution -- fourni par l'appelant (vue Django)
    # ------------------------------------------------------------
    organization_id: str
    project_id: str
    project_name: str
    project_objectives: str

    # ------------------------------------------------------------
    # Entree -- sortie de Discovery, seule source structuree lue
    # ------------------------------------------------------------
    opportunities: Optional[list[dict[str, Any]]]

    # ------------------------------------------------------------
    # Declenchement -- contexte additionnel propre a Requirements,
    # non exclusif comme pour Discovery (prompt et/ou document(s)
    # et/ou reunion(s)), independant de ce qui avait ete choisi pour
    # Discovery.
    # ------------------------------------------------------------
    trigger_prompt: Optional[str]
    trigger_document_ids: Optional[list[str]]
    trigger_meeting_ids: Optional[list[str]]

    # ------------------------------------------------------------
    # Sortie de capture_context_node -- fail-fast seulement si aucune
    # source (Discovery.opportunities compte comme source valide meme
    # sans prompt/document/reunion additionnel)
    # ------------------------------------------------------------
    intake_brief: Optional[str]
    intake_sources: Optional[list[str]]

    # ------------------------------------------------------------
    # Sorties des 6 agents, dans l'ordre de la chaine
    # ------------------------------------------------------------
    product_vision: Optional[dict[str, Any]]                      # name, tagline, problem, solution, business_value, personas
    business_requirements: Optional[list[dict[str, Any]]]         # title, description, priority
    user_stories: Optional[list[dict[str, Any]]]                  # requirement_title, title, as_a, i_want, so_that, description
    acceptance_criteria: Optional[list[dict[str, Any]]]           # story_title, description
    non_functional_requirements: Optional[list[dict[str, Any]]]   # category, items
    risks: Optional[list[dict[str, Any]]]                         # title, impact, probability, mitigation

    status: str
    error: Optional[str]
