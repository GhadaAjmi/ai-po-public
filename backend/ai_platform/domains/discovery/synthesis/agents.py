# ai_platform/domains/discovery/synthesis/agents.py
"""
Opportunity Synthesis Agent. Noeud de fan-in : attend voc_node ET
market_node avant de s'executer. Deduplique et priorise les
opportunites brutes en un ensemble unique, seule sortie consommee par
Requirements.

Fail-fast (contrairement a voc_node/market_node) : si CET agent
echoue, Discovery n'a produit aucune sortie exploitable -- ce n'est
pas une degradation partielle acceptable comme la perte d'une seule
source.
"""

from ai_platform.domains.discovery.synthesis.schemas import OpportunitySynthesisResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es l'Opportunity Synthesis Agent d'un assistant Product Owner. "
    "A partir des opportunites client (VOC) et des tendances/concurrents "
    "marche fournis, deduplique les problemes qui se recoupent, "
    "regroupe-les en opportunites produit distinctes, et estime leur "
    "impact potentiel (low, medium, high). Pour chaque opportunite, "
    "liste dans evidence_sources tous les extraits ou references "
    "sources ayant contribue. Si une source de donnees a echoue et "
    "manque (signale ci-dessous), n'invente pas ce qui aurait pu en "
    "sortir -- travaille uniquement avec ce qui est fourni."
)


def _build_context(state: dict) -> str:
    voc = state.get("voc_opportunities") or []
    trends = state.get("market_trends") or []
    competitors = state.get("market_competitors") or []
    agent_errors = state.get("agent_errors") or {}

    parts = [
        f"--- Opportunites VOC ---\n{voc}",
        f"--- Tendances marche ---\n{trends}",
        f"--- Concurrents ---\n{competitors}",
    ]

    if agent_errors:
        missing = ", ".join(agent_errors.keys())
        parts.append(f"--- Sources indisponibles pour ce cycle : {missing} ---")

    return "\n\n".join(parts)


def run_synthesis_agent(state: dict) -> OpportunitySynthesisResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), OpportunitySynthesisResult)