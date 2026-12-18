# ai_platform/domains/discovery/state.py
"""
State du domaine Discovery -- CHAMPS A PLAT, jamais imbriques.

Ce TypedDict est le schema exact de StateGraph(DiscoveryState). Il est
entierement autonome (organization_id, project_id, project_name,
project_objectives sont redeclares ici, pas heriges d'un state global)
pour que ce sous-graphe reste testable en isolation -- c'est
l'orchestrateur global (etape a venir) qui fera la traduction entre
ProductOwnerState et ce state, jamais l'inverse.

Flux : capture_intake (fail-fast) -> {voc, market} en parallele
(degradation gracieuse) -> synthesize_opportunities (fan-in, fail-fast)
-> opportunities, seule sortie lue par Requirements.
"""

from typing import Annotated, Optional, TypedDict


def merge_agent_errors(existing: Optional[dict], new: Optional[dict]) -> dict:
    """
    Reducer LangGraph : voc_node et market_node s'executent dans le
    MEME superstep (fan-out parallele depuis capture_intake). Si les
    deux echouent simultanement, ils ecrivent tous les deux la cle
    agent_errors -- sans ce reducer, LangGraph leve InvalidUpdateError.
    """
    return {**(existing or {}), **(new or {})}


class VOCOpportunity(TypedDict, total=False):
    pain: str
    desired_outcome: str
    evidence_excerpt: str


class MarketTrend(TypedDict, total=False):
    trend: str
    confidence: float
    source_type: str          # 'WEB' | 'DOCUMENT'
    source_reference: str     # URL si WEB, document_id si DOCUMENT


# ai_platform/domains/discovery/state.py — extrait a remplacer

class MarketCompetitor(TypedDict, total=False):
    name: str
    positioning: str            # 'direct' | 'indirect' | 'substitute'
    target_segment: str
    pricing_model: str
    strengths: list[str]
    weaknesses: list[str]
    notes: str
    confidence: float
    source_type: str            # 'WEB' | 'DOCUMENT'
    source_reference: str


class SynthesizedOpportunity(TypedDict, total=False):
    title: str
    description: str
    estimated_impact: str     # 'low' | 'medium' | 'high'
    evidence_sources: list[str]


class DiscoveryState(TypedDict, total=False):
    # ------------------------------------------------------------
    # Contexte d'execution -- fourni par l'orchestrateur global au
    # moment d'invoquer ce sous-graphe
    # ------------------------------------------------------------
    organization_id: str
    project_id: str
    project_name: str
    project_objectives: str

    # ------------------------------------------------------------
    # Declenchement -- non exclusif : prompt et/ou un ou plusieurs
    # documents et/ou une ou plusieurs reunions peuvent etre combines
    # dans le meme intake.
    # ------------------------------------------------------------
    trigger_prompt: Optional[str]
    trigger_document_ids: Optional[list[str]]
    trigger_meeting_ids: Optional[list[str]]

    # ------------------------------------------------------------
    # Sortie de capture_intake_node -- fail-fast seulement si AUCUNE
    # source fournie n'a pu etre exploitee ; une source individuelle
    # indisponible (document/reunion introuvable) degrade gracieusement
    # plutot que de bloquer les autres sources.
    # ------------------------------------------------------------
    intake_brief: Optional[str]
    intake_sources: Optional[list[str]]      # ex: ["PROMPT", "DOCUMENT:5", "MEETING:23"]

    # ------------------------------------------------------------
    # Contexte memoire optionnel (branche plus tard par with_memory)
    # ------------------------------------------------------------
    retrieved_context: Optional[list[str]]

    # ------------------------------------------------------------
    # Erreurs souples -- voc_node/market_node ne bloquent jamais le
    # graphe, ils ecrivent ici plutot que dans "error"
    # ------------------------------------------------------------
    agent_errors: Annotated[Optional[dict[str, str]], merge_agent_errors]

    # ------------------------------------------------------------
    # Sorties des 2 agents paralleles
    # ------------------------------------------------------------
    voc_opportunities: Optional[list[VOCOpportunity]]
    market_trends: Optional[list[MarketTrend]]
    market_competitors: Optional[list[MarketCompetitor]]

    # ------------------------------------------------------------
    # Sortie de synthese -- LA seule lue par Requirements
    # ------------------------------------------------------------
    opportunities: Optional[list[SynthesizedOpportunity]]

    # ------------------------------------------------------------
    # Pilotage fail-fast (intake, synthesis uniquement)
    # ------------------------------------------------------------
    status: str
    error: Optional[str]