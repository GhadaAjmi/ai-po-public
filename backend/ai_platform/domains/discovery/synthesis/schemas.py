# ai_platform/domains/discovery/synthesis/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class ImpactLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class SynthesizedOpportunityExtraction(BaseModel):
    title: str
    description: str
    estimated_impact: ImpactLevel
    evidence_sources: List[str] = Field(
        default_factory=list,
        description="Union des sources ayant contribue : extraits VOC, URLs ou document_id Market",
    )


class OpportunitySynthesisResult(BaseModel):
    opportunities: List[SynthesizedOpportunityExtraction] = Field(default_factory=list)