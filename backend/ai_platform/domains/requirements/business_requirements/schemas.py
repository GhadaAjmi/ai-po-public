# ai_platform/domains/requirements/business_requirements/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class PriorityLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class BusinessRequirementExtraction(BaseModel):
    title: str
    description: str
    priority: PriorityLevel


class BusinessRequirementsResult(BaseModel):
    requirements: List[BusinessRequirementExtraction] = Field(default_factory=list)
