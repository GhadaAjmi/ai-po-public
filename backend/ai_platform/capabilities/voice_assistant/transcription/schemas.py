from typing import List, Optional

from pydantic import BaseModel, Field


class TranscriptionSegment(BaseModel):
    """
    Un segment de transcription.
    """

    start: float = Field(
        ge=0,
        description="Temps de debut en secondes",
    )

    end: float = Field(
        ge=0,
        description="Temps de fin en secondes",
    )

    text: str = Field(
        min_length=1,
        description="Texte du segment",
    )


class TranscriptionResult(BaseModel):
    """
    Resultat complet de la transcription.
    """

    text: str = Field(
        min_length=1,
        description="Transcription complete",
    )

    language: Optional[str] = Field(
        default=None,
        description="Langue detectee",
    )

    segments: List[TranscriptionSegment] = Field(
        default_factory=list
    )

    duration: Optional[float] = Field(
        default=None,
        ge=0,
    )
