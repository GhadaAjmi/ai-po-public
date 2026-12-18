# ai_platform/domains/requirements/product_vision/schemas.py
from typing import List

from pydantic import BaseModel, Field


class PersonaExtraction(BaseModel):
    name: str = Field(description="Role ou type d'utilisateur, ex: 'Product Owner', 'Client final'")
    actions: List[str] = Field(default_factory=list, description="Ce que ce persona fait avec le produit")


class ProductVisionResult(BaseModel):
    name: str = Field(description="Nom court du produit")
    tagline: str = Field(description="Phrase d'accroche resumant la proposition de valeur")
    problem: str = Field(description="Probleme que le produit resout")
    solution: str = Field(description="Comment le produit resout ce probleme")
    business_value: List[str] = Field(default_factory=list, description="Benefices metier attendus")
    personas: List[PersonaExtraction] = Field(default_factory=list)
