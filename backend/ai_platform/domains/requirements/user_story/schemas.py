# ai_platform/domains/requirements/user_story/schemas.py
from typing import List

from pydantic import BaseModel, Field


class UserStoryExtraction(BaseModel):
    requirement_title: str = Field(
        description="Doit correspondre EXACTEMENT au titre d'une exigence metier fournie"
    )
    title: str = Field(
        max_length=150,
        description=(
            "Titre COURT et descriptif de la story (quelques mots, ex: "
            "'Gestion centralisee des offres de stage') -- JAMAIS la phrase "
            "complete 'En tant que ... je veux ... afin de ...', qui va "
            "dans les champs as_a/i_want/so_that ci-dessous."
        ),
    )
    as_a: str = Field(description="Type d'utilisateur concerne : 'En tant que ...'")
    i_want: str = Field(description="Besoin exprime : 'Je veux ...'")
    so_that: str = Field(description="Benefice attendu : 'Afin de ...'")
    description: str = ""


class UserStoryGenerationResult(BaseModel):
    user_stories: List[UserStoryExtraction] = Field(default_factory=list)
