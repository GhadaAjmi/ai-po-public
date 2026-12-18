# ai_platform/domains/delivery/uat/schemas.py
from typing import List

from pydantic import BaseModel, Field


class UatScenarioExtraction(BaseModel):
    story_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    scenario: str
    steps: List[str] = Field(default_factory=list)
    expected_result: str


class UatResult(BaseModel):
    scenarios: List[UatScenarioExtraction] = Field(default_factory=list)
