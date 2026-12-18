# ai_platform/domains/backlog/roadmap/schemas.py
from typing import List

from pydantic import BaseModel, Field


class RoadmapMilestoneExtraction(BaseModel):
    title: str
    description: str = ""
    target_order: int = Field(ge=0, description="Position de ce jalon dans la roadmap, 0 = premier")
    story_titles: List[str] = Field(
        description=(
            "Titres EXACTS des stories regroupees dans ce jalon, recopies "
            "tels quels depuis le backlog priorise fourni en contexte. "
            "OBLIGATOIRE : ne jamais laisser ce champ vide, chaque jalon "
            "doit regrouper au moins une story."
        )
    )


class RoadmapResult(BaseModel):
    milestones: List[RoadmapMilestoneExtraction] = Field(default_factory=list)
