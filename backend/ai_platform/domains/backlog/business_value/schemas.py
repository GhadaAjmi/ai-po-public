# ai_platform/domains/backlog/business_value/schemas.py
from typing import List

from pydantic import BaseModel, Field


class BusinessValueExtraction(BaseModel):
    story_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    business_value: int = Field(ge=0, le=100)
    rationale: str = ""


class BusinessValueResult(BaseModel):
    scores: List[BusinessValueExtraction] = Field(default_factory=list)
