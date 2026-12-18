# ai_platform/domains/requirements/acceptance_criteria/schemas.py
from typing import List

from pydantic import BaseModel, Field


class AcceptanceCriterionExtraction(BaseModel):
    story_title: str = Field(
        description="Doit correspondre EXACTEMENT au titre d'une User Story fournie"
    )
    description: str


class AcceptanceCriteriaGenerationResult(BaseModel):
    acceptance_criteria: List[AcceptanceCriterionExtraction] = Field(default_factory=list)
