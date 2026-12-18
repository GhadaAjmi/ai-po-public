# ai_platform/domains/discovery/voc/agents.py
"""
Voice of Customer Agent. Consomme le brief d'intake normalise, plus un
contexte memoire optionnel issu de reunions client passees.
"""

from ai_platform.shared.llm_client import extract_structured
from ai_platform.domains.discovery.voc.schemas import VOCExtractionResult

SYSTEM_PROMPT = (
    "Tu es le Voice of Customer Agent d'un assistant Product Owner. A "
    "partir du brief fourni (cahier des charges, synthese de reunion "
    "client, ou idee produit exprimee par le Product Owner) et du "
    "contexte historique eventuel, identifie les opportunites produit : "
    "pour chacune, distingue la douleur/friction constatee (pain) du "
    "resultat que l'utilisateur cherche a atteindre (desired_outcome). "
    "Cite un extrait EXACT du brief comme preuve (evidence_excerpt). "
    "N'invente jamais une opportunite non appuyee par le texte fourni."
)


def _build_context(state: dict) -> str:
    brief = state.get("intake_brief", "") or ""
    historical_context = state.get("retrieved_context") or []

    parts = [f"--- Brief ---\n{brief}"]
    if historical_context:
        bullet_list = "\n".join(f"- {item}" for item in historical_context)
        parts.append(f"--- Contexte historique (reunions client passees) ---\n{bullet_list}")

    return "\n\n".join(parts)


def run_voc_agent(state: dict) -> VOCExtractionResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), VOCExtractionResult)