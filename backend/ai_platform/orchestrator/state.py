# ai_platform/orchestrator/state.py
"""
State global de l'orchestrateur Product Owner. Compose les sous-states
de chaque domaine plutot que l'inverse : chaque domaine reste testable
en isolation avec seulement SON sous-state.

C'est CE TypedDict, et lui seul, qui est passe a StateGraph(...) au
niveau de l'orchestrateur global (etape 8). Les sous-orchestrateurs de
phase (etape 3+) manipulent chacun leur propre sous-state via la cle
correspondante (state["discovery"], state["requirements"], ...).
"""

from typing import Literal, Optional, TypedDict

from ai_platform.domains.backlog.state import BacklogState
from ai_platform.domains.delivery.state import DeliveryState
from ai_platform.domains.discovery.state import DiscoveryState
from ai_platform.domains.monitoring.state import MonitoringState
from ai_platform.domains.requirements.state import RequirementsState

PhaseName = Literal["discovery", "requirements", "backlog", "delivery", "monitoring"]


class ProductOwnerState(TypedDict, total=False):
    # ------------------------------------------------------------
    # Contexte d'execution -- traverse TOUS les domaines sans jamais
    # changer. Permet a n'importe quel agent d'interroger la memoire
    # (ai_platform.capabilities.memory, etape 9) ou de retrouver le
    # projet concerne sans redemander l'info a Django a chaque appel.
    # ------------------------------------------------------------
    organization_id: str
    project_id: str
    project_name: str
    project_objectives: str
    triggered_by_user_id: str

    # ------------------------------------------------------------
    # Pilotage du graphe global
    # ------------------------------------------------------------
    current_phase: PhaseName
    cycle_count: int
    status: str
    error: Optional[str]

    # ------------------------------------------------------------
    # Sous-states composes -- un champ par domaine
    # ------------------------------------------------------------
    discovery: DiscoveryState
    requirements: RequirementsState
    backlog: BacklogState
    delivery: DeliveryState
    monitoring: MonitoringState