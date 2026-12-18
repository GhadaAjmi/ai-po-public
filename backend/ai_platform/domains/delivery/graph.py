# ai_platform/domains/delivery/graph.py
"""
Orchestrateur LangGraph du domaine Delivery.

Topologie -- chaine sequentielle fail-fast (voir graph_nodes.py) :

    START -> capture_context -> sprint_planning -> task_assignment
          -> uat -> END

    A chaque etape : echec -> handle_failure -> END
"""

from typing import Any, Dict, List, Optional

from langgraph.graph import END, START, StateGraph

from ai_platform.shared.routing import make_handle_failure_node, route_on_error

from ai_platform.domains.delivery.state import DeliveryState
from ai_platform.domains.delivery.graph_nodes import (
    capture_context_node,
    sprint_planning_node,
    task_assignment_node,
    uat_node,
)

handle_failure_node = make_handle_failure_node("delivery")

_CHAIN = [
    ("capture_context", capture_context_node),
    ("sprint_planning", sprint_planning_node),
    ("task_assignment", task_assignment_node),
    ("uat", uat_node),
]


def build_delivery_graph():
    graph = StateGraph(DeliveryState)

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


delivery_graph = build_delivery_graph()


def run_delivery(
    organization_id: str,
    project_id: str,
    project_name: str,
    prioritized_backlog: List[dict],
    roadmap_milestones: Optional[List[dict]] = None,
    dependencies: Optional[List[dict]] = None,
    user_stories: Optional[List[dict]] = None,
    acceptance_criteria: Optional[List[dict]] = None,
    trigger_prompt: str = "",
    trigger_document_ids: Optional[List[str]] = None,
    trigger_meeting_ids: Optional[List[str]] = None,
) -> DeliveryState:
    initial_state: Dict[str, Any] = {
        "organization_id": organization_id,
        "project_id": project_id,
        "project_name": project_name,
        "prioritized_backlog": prioritized_backlog or [],
        "roadmap_milestones": roadmap_milestones or [],
        "dependencies": dependencies or [],
        "user_stories": user_stories or [],
        "acceptance_criteria": acceptance_criteria or [],
        "trigger_prompt": trigger_prompt or None,
        "trigger_document_ids": trigger_document_ids or [],
        "trigger_meeting_ids": trigger_meeting_ids or [],
    }
    return delivery_graph.invoke(initial_state)
