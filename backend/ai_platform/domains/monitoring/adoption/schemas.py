# ai_platform/domains/monitoring/adoption/schemas.py
from typing import List

from pydantic import BaseModel, Field


class AdoptionResult(BaseModel):
    adoption_rate_estimate: str = Field(
        description=(
            "Estimation QUALITATIVE (pas de mesure d'analytics reelle), "
            "appuyee sur les retours utilisateurs reels captures en "
            "reunion quand ils sont disponibles, sinon une projection"
        )
    )
    adoption_blockers: List[str] = Field(default_factory=list)
    adoption_recommendations: List[str] = Field(default_factory=list)
