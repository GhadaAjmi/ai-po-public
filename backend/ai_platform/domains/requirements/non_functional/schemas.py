# ai_platform/domains/requirements/non_functional/schemas.py
from typing import List

from pydantic import BaseModel, Field


class NFRCategoryExtraction(BaseModel):
    category: str = Field(description="Ex: Performance, Securite, Fiabilite, Utilisabilite")
    items: List[str] = Field(default_factory=list)


class NonFunctionalRequirementsResult(BaseModel):
    categories: List[NFRCategoryExtraction] = Field(default_factory=list)
