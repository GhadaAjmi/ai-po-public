from pydantic import BaseModel, Field


class AudioInput(BaseModel):
    """
    Donnees necessaires pour traiter un fichier audio.
    """

    meeting_id: str = Field(
        min_length=1,
        description="Identifiant de la reunion",
    )

    audio_path: str = Field(
        min_length=1,
        description="Chemin vers le fichier audio",
    )

    audio_filename: str = Field(
        min_length=1,
        description="Nom du fichier audio",
    )

    audio_content_type: str = Field(
        min_length=1,
        description="Type MIME du fichier",
    )

    audio_size: int = Field(
        gt=0,
        description="Taille du fichier en bytes",
    )
