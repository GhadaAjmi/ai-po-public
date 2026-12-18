import os
from functools import lru_cache

from ai_platform.capabilities.voice_assistant.transcription.schemas import (
    TranscriptionResult,
)

from ai_platform.capabilities.voice_assistant.transcription.whisper_service import (
    WhisperTranscriptionService,
)

# Taille du modele Whisper utilisee, surchargeable via l'environnement
# (tiny / base / small / medium / large). "base" est un bon compromis
# vitesse/qualite pour du francais courant.
WHISPER_MODEL_NAME = os.environ.get("WHISPER_MODEL_NAME", "base")


@lru_cache(maxsize=1)
def get_transcription_service() -> WhisperTranscriptionService:
    """
    Retourne une instance unique du service Whisper.

    Le modele Whisper est lourd a charger.
    On evite donc de le charger a chaque transcription.
    """

    return WhisperTranscriptionService(
        model_name=WHISPER_MODEL_NAME
    )


def transcribe_audio(
    audio_path: str,
    language: str | None = None,
) -> TranscriptionResult:
    """
    Fonction publique utilisee par le workflow.
    """

    service = get_transcription_service()

    return service.transcribe(
        audio_path=audio_path,
        language=language,
    )
