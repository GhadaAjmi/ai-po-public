# ai_platform/domains/discovery/graph.py
"""
Orchestrateur LangGraph du domaine Discovery.

Topologie (voir diagramme Mermaid valide) :

    START -> capture_intake --continue--> {voc, market} (parallele)
                             --failure--> handle_failure

    voc -----\
              +--> synthesize_opportunities --continue--> END
    market ---/                             --failure--> handle_failure

    handle_failure -> END
"""

from typing import Any, Dict

from langgraph.graph import END, START, StateGraph

from ai_platform.shared.routing import make_handle_failure_node, route_on_error

from ai_platform.domains.discovery.state import DiscoveryState


def _route_after_intake(state: Dict[str, Any]):
    """
    Fan-out vers voc ET market en une seule branche conditionnelle :
    LangGraph identifie chaque branche par le nom de sa fonction de
    routage, donc deux add_conditional_edges avec la MEME fonction
    (route_on_error) sur le MEME noeud source levent une
    ValueError("Branch with name ... already exists"). Retourner une
    liste de noeuds cibles depuis une unique fonction de routage est le
    mecanisme supporte par LangGraph pour un fan-out conditionnel.
    """
    if route_on_error(state) == "failure":
        return ["handle_failure"]
    return ["voc", "market"]

from ai_platform.domains.discovery.intake.node import capture_intake_node
from ai_platform.domains.discovery.graph_nodes import (
    market_node,
    synthesize_opportunities_node,
    voc_node,
)

handle_failure_node = make_handle_failure_node("discovery")


def build_discovery_graph():
    graph = StateGraph(DiscoveryState)

    graph.add_node("capture_intake", capture_intake_node)
    graph.add_node("voc", voc_node)
    graph.add_node("market", market_node)
    graph.add_node("synthesize_opportunities", synthesize_opportunities_node)
    graph.add_node("handle_failure", handle_failure_node)

    graph.add_edge(START, "capture_intake")

    graph.add_conditional_edges("capture_intake", _route_after_intake)

    graph.add_edge("voc", "synthesize_opportunities")
    graph.add_edge("market", "synthesize_opportunities")

    graph.add_conditional_edges(
        "synthesize_opportunities",
        route_on_error,
        {"continue": END, "failure": "handle_failure"},
    )

    graph.add_edge("handle_failure", END)

    return graph.compile()


discovery_graph = build_discovery_graph()


def run_discovery(
    organization_id: str,
    project_id: str,
    project_name: str,
    project_objectives: str,
    trigger_prompt: str = "",
    trigger_document_ids: list = None,
    trigger_meeting_ids: list = None,
) -> DiscoveryState:
    """
    Intake non exclusif : trigger_prompt et/ou trigger_document_ids et/ou
    trigger_meeting_ids peuvent etre combines librement dans le meme
    appel -- capture_intake_node les concatene en un seul brief.
    """
    initial_state: Dict[str, Any] = {
        "organization_id": organization_id,
        "project_id": project_id,
        "project_name": project_name,
        "project_objectives": project_objectives,
        "trigger_prompt": trigger_prompt or None,
        "trigger_document_ids": trigger_document_ids or [],
        "trigger_meeting_ids": trigger_meeting_ids or [],
    }
    return discovery_graph.invoke(initial_state)