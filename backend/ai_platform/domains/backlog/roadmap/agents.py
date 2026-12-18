# ai_platform/domains/backlog/roadmap/agents.py
"""
Roadmap Agent. Dernier maillon de Backlog : regroupe le backlog
priorise en jalons de roadmap, en respectant l'ordre de priorite et
les dependances.
"""

from ai_platform.domains.backlog.roadmap.schemas import RoadmapResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "IMPORTANT : chaque jalon que tu produis DOIT avoir un champ "
    "story_titles NON VIDE, contenant les titres EXACTS (copies-colles, "
    "sans reformulation) des stories du backlog priorise regroupees dans "
    "ce jalon. Un jalon sans story_titles n'a aucune utilite et ne doit "
    "jamais etre produit.\n\n"
    "Tu es le Roadmap Agent d'un assistant Product Owner. A partir du "
    "backlog priorise et des dependances entre stories, propose une "
    "roadmap de quelques jalons (milestones) regroupant les stories dans "
    "l'ordre ou elles devraient etre livrees. Respecte l'ordre de "
    "priorite et les dependances (une story qui en bloque une autre doit "
    "etre dans un jalon anterieur ou egal).\n\n"
    "Exemple de jalon correctement rempli, si le backlog priorise "
    "contient une story intitulee \"Publier une offre de stage\" : "
    "{\"title\": \"Milestone 1 : Publication des offres\", "
    "\"description\": \"...\", \"target_order\": 0, "
    "\"story_titles\": [\"Publier une offre de stage\"]}.\n\n"
    "RAPPEL FINAL : le champ story_titles DOIT correspondre EXACTEMENT "
    "(caractere pour caractere) aux titres fournis dans le backlog "
    "priorise, et ne doit JAMAIS etre laisse vide."
)


def _build_context(state: dict) -> str:
    prioritized_backlog = state.get("prioritized_backlog") or []
    dependencies = state.get("dependencies") or []

    return (
        f"--- Backlog priorise ---\n{prioritized_backlog}\n\n"
        f"--- Dependances ---\n{dependencies}"
    )


def run_roadmap_agent(state: dict) -> RoadmapResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), RoadmapResult)
