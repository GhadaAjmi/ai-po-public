# ai_platform/domains/requirements/risk/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class RiskLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class RiskExtraction(BaseModel):
    title: str
    impact: RiskLevel
    probability: RiskLevel
    mitigation: str = Field(description="Strategie proposee pour attenuer ce risque")


class RiskAnalysisResult(BaseModel):
    risks: List[RiskExtraction] = Field(default_factory=list)
