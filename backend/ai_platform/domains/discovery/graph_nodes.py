# ai_platform/domains/discovery/graph_nodes.py
"""
Noeuds LangGraph du domaine Discovery -- retours a plat.

voc_node/market_node : degradation gracieuse, ecrivent dans
agent_errors (reducer), ne bloquent jamais le graphe.

synthesize_opportunities_node : fail-fast, comme capture_intake_node --
c'est le point de sortie de toute la phase, un echec ici doit arreter
le graphe plutot que de laisser passer un state incomplet vers
Requirements.
"""

from typing import Any, Dict

from ai_platform.domains.discovery.market.agents import run_market_insight_agent
from ai_platform.domains.discovery.synthesis.agents import run_synthesis_agent
from ai_platform.domains.discovery.voc.agents import run_voc_agent


def _agent_error_update(agent_name: str, message: str) -> Dict[str, Any]:
    return {"agent_errors": {agent_name: message}}


def voc_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_voc_agent(state)
        return {"voc_opportunities": [o.model_dump() for o in result.opportunities]}
    except Exception as exc:
        return _agent_error_update("voc", str(exc))


def market_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_market_insight_agent(state)
        return {
            "market_trends": [t.model_dump() for t in result.trends],
            "market_competitors": [c.model_dump() for c in result.competitors],
        }
    except Exception as exc:
        return _agent_error_update("market", str(exc))


def synthesize_opportunities_node(state: Dict[str, Any]) -> Dict[str, Any]:
    try:
        result = run_synthesis_agent(state)
        return {"opportunities": [o.model_dump() for o in result.opportunities]}
    except Exception as exc:
        return {"error": f"Erreur Opportunity Synthesis : {exc}"}