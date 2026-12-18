# ai_platform/domains/monitoring/graph.py
"""
Orchestrateur LangGraph du domaine Monitoring.

Topologie -- chaine sequentielle fail-fast (voir graph_nodes.py) :

    START -> capture_context -> kpi -> adoption -> risk_monitoring -> END

    A chaque etape : echec -> handle_failure -> END
"""

from typing import Any, Dict, List, Optional

from langgraph.graph import END, START, StateGraph

from ai_platform.shared.routing import make_handle_failure_node, route_on_error

from ai_platform.domains.monitoring.state import MonitoringState
from ai_platform.domains.monitoring.graph_nodes import (
    adoption_node,
    capture_context_node,
    kpi_node,
    risk_monitoring_node,
)

handle_failure_node = make_handle_failure_node("monitoring")

_CHAIN = [
    ("capture_context", capture_context_node),
    ("kpi", kpi_node),
    ("adoption", adoption_node),
    ("risk_monitoring", risk_monitoring_node),
]


def build_monitoring_graph():
    graph = StateGraph(MonitoringState)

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


monitoring_graph = build_monitoring_graph()


def run_monitoring(
    organization_id: str,
    project_id: str,
    project_name: str,
    opportunities: Optional[List[dict]] = None,
    product_vision: Optional[dict] = None,
    dependencies: Optional[List[dict]] = None,
    trigger_prompt: str = "",
    trigger_document_ids: Optional[List[str]] = None,
    trigger_meeting_ids: Optional[List[str]] = None,
) -> MonitoringState:
    initial_state: Dict[str, Any] = {
        "organization_id": organization_id,
        "project_id": project_id,
        "project_name": project_name,
        "opportunities": opportunities or [],
        "product_vision": product_vision or {},
        "dependencies": dependencies or [],
        "trigger_prompt": trigger_prompt or None,
        "trigger_document_ids": trigger_document_ids or [],
        "trigger_meeting_ids": trigger_meeting_ids or [],
    }
    return monitoring_graph.invoke(initial_state)
