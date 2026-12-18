# ai_platform/domains/discovery/voc/schemas.py
from typing import List

from pydantic import BaseModel, Field


class VOCOpportunityExtraction(BaseModel):
    pain: str = Field(description="Douleur/friction constatee, telle qu'exprimee ou implicite dans le brief")
    desired_outcome: str = Field(description="Resultat que le client/utilisateur cherche a atteindre")
    evidence_excerpt: str = Field(default="", description="Extrait EXACT du brief justifiant cette opportunite")


class VOCExtractionResult(BaseModel):
    opportunities: List[VOCOpportunityExtraction] = Field(default_factory=list)