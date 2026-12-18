# ai_platform/domains/requirements/risk/agents.py
"""
Risk Analysis Agent. Dernier maillon de Requirements : identifie les
risques projet a partir de tout ce qui a ete produit en amont.
"""

from ai_platform.domains.requirements.risk.schemas import RiskAnalysisResult
from ai_platform.shared.llm_client import extract_structured

SYSTEM_PROMPT = (
    "Tu es le Risk Analysis Agent d'un assistant Product Owner. A partir "
    "des opportunites, de la vision produit et des exigences metier "
    "fournies, identifie les risques principaux du projet (techniques, "
    "produit, organisationnels...). Pour chaque risque : un titre, un "
    "niveau d'impact (Low, Medium, High), une probabilite (Low, Medium, "
    "High), et une strategie de mitigation concrete."
)


def _build_context(state: dict) -> str:
    opportunities = state.get("opportunities") or []
    vision = state.get("product_vision") or {}
    requirements = state.get("business_requirements") or []

    return (
        f"--- Opportunites produit ---\n{opportunities}\n\n"
        f"--- Vision produit ---\n{vision}\n\n"
        f"--- Exigences metier ---\n{requirements}"
    )


def run_risk_analysis_agent(state: dict) -> RiskAnalysisResult:
    return extract_structured(SYSTEM_PROMPT, _build_context(state), RiskAnalysisResult)
