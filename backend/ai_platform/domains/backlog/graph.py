# ai_platform/domains/backlog/graph.py
"""
Orchestrateur LangGraph du domaine Backlog.

Topologie -- chaine sequentielle fail-fast (voir graph_nodes.py) :

    START -> capture_context -> business_value -> dependency_analysis
          -> prioritization -> roadmap -> END

    A chaque etape : echec -> handle_failure -> END
"""

from typing import Any, Dict, List, Optional

from langgraph.graph import END, START, StateGraph

from ai_platform.shared.routing import make_handle_failure_node, route_on_error

from ai_platform.domains.backlog.state import BacklogState
from ai_platform.domains.backlog.graph_nodes import (
    business_value_node,
    capture_context_node,
    dependency_analysis_node,
    prioritization_node,
    roadmap_node,
)

handle_failure_node = make_handle_failure_node("backlog")

_CHAIN = [
    ("capture_context", capture_context_node),
    ("business_value", business_value_node),
    ("dependency_analysis", dependency_analysis_node),
    ("prioritization", prioritization_node),
    ("roadmap", roadmap_node),
]


def build_backlog_graph():
    graph = StateGraph(BacklogState)

    for name, node in _CHAIN:
        graph.add_node(name, node)
    graph.add_node("handle_failure", handle_failure_node)

    graph.add_edge(START, _CHAIN[0][0])

    for (name, _), (next_name, _) in zip(_CHAIN, _CHAIN[1:]):
        graph.add_conditional_edges(
            name, route_on_error, {"continue": next_name, "failure": "handle_failure"}
        )

    last_name = _CHAIN[-1][0]
    graph.add_conditional_edges(
        last_name, route_on_error, {"continue": END, "failure": "handle_failure"}
    )

    graph.add_edge("handle_failure", END)

    return graph.compile()


backlog_graph = build_backlog_graph()


def run_backlog(
    organization_id: str,
    project_id: str,
    project_name: str,
    user_stories: List[dict],
    opportunities: Optional[List[dict]] = None,
    trigger_prompt: str = "",
    trigger_document_ids: Optional[List[str]] = None,
    trigger_meeting_ids: Optional[List[str]] = None,
) -> BacklogState:
    initial_state: Dict[str, Any] = {
        "organization_id": organization_id,
        "project_id": project_id,
        "project_name": project_name,
        "user_stories": user_stories or [],
        "opportunities": opportunities or [],
        "trigger_prompt": trigger_prompt or None,
        "trigger_document_ids": trigger_document_ids or [],
        "trigger_meeting_ids": trigger_meeting_ids or [],
    }
    return backlog_graph.invoke(initial_state)
