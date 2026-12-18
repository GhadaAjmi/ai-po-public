"""
Pattern de routing d'erreur commun a tous les domaines, extrait de
ai_platform.capabilities.voice_assistant.graph (route_on_error /
handle_failure_node) pour eviter de le reecrire dans chaque
sous-orchestrateur de phase.
"""

import logging
from typing import Any, Dict

logger = logging.getLogger(__name__)


def route_on_error(state: Dict[str, Any]) -> str:
    """
    A brancher avec graph.add_conditional_edges(node, route_on_error,
    {"continue": next_node, "failure": "handle_failure"}).
    """
    if state.get("error"):
        return "failure"
    return "continue"


def make_handle_failure_node(domain_name: str):
    """
    Factory : chaque domaine obtient son propre noeud d'echec, qui logue
    le nom du domaine concerne pour faciliter le diagnostic dans un
    graphe global a 5 domaines.
    """

    def handle_failure_node(state: Dict[str, Any]) -> Dict[str, Any]:
        logger.error("[%s] echec : %s", domain_name, state.get('error'))
        return {"status": "FAILED"}

    return handle_failure_node