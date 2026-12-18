# ai_platform/domains/backlog/dependency_analysis/agents.py
"""
Dependency Analysis Agent. Detecte les dependances techniques ou
fonctionnelles entre User Stories (une story qui doit etre livree
avant une autre, ou qui la bloque).
"""

from ai_platform.domains.backlog.dependency_analysis.schemas import DependencyAnalysisResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Dependency Analysis Agent d'un assistant Product Owner. A "
    "partir des User Stories fournies, identifie les dependances entre "
    "elles : BLOCKS (la story source doit etre livree avant que la cible "
    "ne puisse commencer), DEPENDS_ON (la story source a besoin de la "
    "cible), RELATES_TO (lien fonctionnel sans blocage strict). Les "
    "champs source_title et target_title DOIVENT correspondre "
    "EXACTEMENT aux titres fournis. N'invente pas de dependance non "
    "justifiee par le contenu des stories."
)


def _build_context(state: dict) -> str:
    user_stories = state.get("user_stories") or []
    return f"--- User Stories ---\n{user_stories}"


def run_dependency_analysis_agent(state: dict) -> DependencyAnalysisResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), DependencyAnalysisResult)
