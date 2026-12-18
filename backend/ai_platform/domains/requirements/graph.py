# ai_platform/domains/requirements/graph.py
"""
Orchestrateur LangGraph du domaine Requirements.

Topologie -- chaine sequentielle fail-fast (voir graph_nodes.py) :

    START -> capture_context -> product_vision -> business_requirements
          -> user_story -> acceptance_criteria -> non_functional_requirements
          -> risk_analysis -> END

    A chaque etape : echec -> handle_failure -> END
"""

from typing import Any, Dict, List, Optional

from langgraph.graph import END, START, StateGraph

from ai_platform.shared.routing import make_handle_failure_node, route_on_error

from ai_platform.domains.requirements.state import RequirementsState
from ai_platform.domains.requirements.graph_nodes import (
    acceptance_criteria_node,
    business_requirements_node,
    capture_context_node,
    non_functional_node,
    product_vision_node,
    risk_analysis_node,
    user_story_node,
)

handle_failure_node = make_handle_failure_node("requirements")

_CHAIN = [
    ("capture_context", capture_context_node),
    ("product_vision", product_vision_node),
    ("business_requirements", business_requirements_node),
    ("user_story", user_story_node),
    ("acceptance_criteria", acceptance_criteria_node),
    ("non_functional_requirements", non_functional_node),
    ("risk_analysis", risk_analysis_node),
]


def build_requirements_graph():
    graph = StateGraph(RequirementsState)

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


requirements_graph = build_requirements_graph()


def run_requirements(
    organization_id: str,
    project_id: str,
    project_name: str,
    project_objectives: str,
    opportunities: List[dict],
    trigger_prompt: str = "",
    trigger_document_ids: Optional[List[str]] = None,
    trigger_meeting_ids: Optional[List[str]] = None,
) -> RequirementsState:
    initial_state: Dict[str, Any] = {
        "organization_id": organization_id,
        "project_id": project_id,
        "project_name": project_name,
        "project_objectives": project_objectives,
        "opportunities": opportunities or [],
        "trigger_prompt": trigger_prompt or None,
        "trigger_document_ids": trigger_document_ids or [],
        "trigger_meeting_ids": trigger_meeting_ids or [],
    }
    return requirements_graph.invoke(initial_state)
