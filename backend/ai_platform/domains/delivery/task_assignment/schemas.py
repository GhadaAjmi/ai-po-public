# ai_platform/domains/delivery/task_assignment/schemas.py
from typing import List

from pydantic import BaseModel, Field


class TaskAssignmentExtraction(BaseModel):
    story_title: str = Field(description="Doit correspondre EXACTEMENT au titre d'une User Story fournie")
    suggested_assignee: str = Field(description="Doit correspondre EXACTEMENT au nom d'un membre de l'equipe fourni")
    rationale: str = Field(description="Pourquoi cette personne : competence, charge actuelle")


class TaskAssignmentResult(BaseModel):
    assignments: List[TaskAssignmentExtraction] = Field(default_factory=list)
