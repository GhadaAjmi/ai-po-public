# ai_platform/domains/backlog/dependency_analysis/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class DependencyType(str, Enum):
    BLOCKS = "BLOCKS"
    DEPENDS_ON = "DEPENDS_ON"
    RELATES_TO = "RELATES_TO"


class DependencyExtraction(BaseModel):
    source_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    target_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    dependency_type: DependencyType
    description: str = ""


class DependencyAnalysisResult(BaseModel):
    dependencies: List[DependencyExtraction] = Field(default_factory=list)
