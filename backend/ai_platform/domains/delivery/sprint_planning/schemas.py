# ai_platform/domains/delivery/sprint_planning/schemas.py
from typing import List

from pydantic import BaseModel, Field


class SprintStoryExtraction(BaseModel):
    story_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    story_points: int = Field(ge=1, le=13, description="Estimation d'effort (suite Fibonacci simplifiee)")
    estimated_days: int = Field(
        ge=1, description="Estimation du nombre de jours ouvres necessaires pour completer cette story seule"
    )


class SprintExtraction(BaseModel):
    name: str
    goal: str = ""
    order: int = Field(ge=0, description="Position de ce sprint, 0 = premier")
    duration_days: int = Field(
        ge=1, description="Duree totale estimee du sprint en jours ouvres (timebox realiste pour completer ses stories)"
    )
    stories: List[SprintStoryExtraction] = Field(
        description="OBLIGATOIRE : la liste des stories affectees a ce sprint, jamais vide"
    )


class SprintPlanningResult(BaseModel):
    sprints: List[SprintExtraction] = Field(default_factory=list)
