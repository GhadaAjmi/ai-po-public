# ai_platform/domains/discovery/market/schemas.py
from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class SourceType(str, Enum):
    WEB = "WEB"
    DOCUMENT = "DOCUMENT"


class CompetitorPositioning(str, Enum):
    DIRECT = "direct"           # resout le meme probleme, meme cible
    INDIRECT = "indirect"       # resout un probleme adjacent
    SUBSTITUTE = "substitute"   # alternative non-produit (ex: tableur, processus manuel)


class MarketTrendExtraction(BaseModel):
    trend: str
    confidence: float = Field(ge=0.0, le=1.0)
    source_type: SourceType
    source_reference: str = Field(description="URL si WEB, document_id si DOCUMENT")


class MarketCompetitorExtraction(BaseModel):
    name: str
    positioning: CompetitorPositioning = Field(
        description="direct (meme probleme/cible), indirect (probleme adjacent), "
        "ou substitute (alternative non-produit, ex: process manuel)"
    )
    target_segment: str = Field(default="", description="Segment de clientele cible du concurrent")
    pricing_model: str = Field(
        default="inconnu", description="Ex: 'freemium', 'abonnement 29$/mois', 'inconnu' si non trouve"
    )
    strengths: List[str] = Field(default_factory=list, description="Points forts identifies")
    weaknesses: List[str] = Field(default_factory=list, description="Points faibles ou limites identifies")
    notes: str = Field(default="", description="Observation libre non couverte par les champs ci-dessus")
    confidence: float = Field(ge=0.0, le=1.0, default=0.5)
    source_type: SourceType
    source_reference: str


class MarketInsightExtractionResult(BaseModel):
    trends: List[MarketTrendExtraction] = Field(default_factory=list)
    competitors: List[MarketCompetitorExtraction] = Field(default_factory=list)