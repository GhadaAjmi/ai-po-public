# ai_platform/domains/monitoring/risk_monitoring/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class RiskLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class MonitoringRiskExtraction(BaseModel):
    title: str
    category: str = Field(description="Ex: Technique, Adoption, Planning, Qualite")
    impact: RiskLevel
    probability: RiskLevel
    mitigation: str


class RiskMonitoringResult(BaseModel):
    risks: List[MonitoringRiskExtraction] = Field(default_factory=list)
