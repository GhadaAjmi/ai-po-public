# ai_platform/domains/backlog/prioritization/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class PriorityLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class PrioritizedStoryExtraction(BaseModel):
    story_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    priority: PriorityLevel
    order: int = Field(ge=0, description="Position dans le backlog priorise, 0 = premier")
    rationale: str = ""


class PrioritizationResult(BaseModel):
    prioritized_stories: List[PrioritizedStoryExtraction] = Field(default_factory=list)
