import shutil
from pathlib import Path

import whisper

from ai_platform.capabilities.voice_assistant.transcription.schemas import (
    TranscriptionResult,
    TranscriptionSegment,
)


class WhisperTranscriptionService:
    """
    Service responsable de la transcription audio avec Whisper.
    """

    def __init__(
        self,
        model_name: str = "base",
    ):
        """
        Initialise le modele Whisper.

        model_name peut etre :

        - tiny
        - base
        - small
        - medium
        - large
        """
        if shutil.which("ffmpeg") is None:
            raise RuntimeError(
                "ffmpeg est introuvable dans le PATH. Installez-le "
                "(ex: 'choco install ffmpeg' sous Windows) et redemarrez "
                "le worker Celery -- Whisper en depend pour decoder l'audio."
            )

        self.model_name = model_name

        # Chargement du modele
        self.model = whisper.load_model(model_name)

    def transcribe(
        self,
        audio_path: str,
        language: str | None = None,
    ) -> TranscriptionResult:
        """
        Transcrit un fichier audio.
        """

        path = Path(audio_path)

        if not path.exists():
            raise FileNotFoundError(
                f"Fichier audio introuvable : {audio_path}"
            )

        options = {
            "task": "transcribe",
            "fp16": False,
        }

        if language:
            options["language"] = language

        result = self.model.transcribe(
            str(path),
            **options,
        )

        segments = []

        for segment in result.get("segments", []):
            segments.append(
                TranscriptionSegment(
                    start=segment["start"],
                    end=segment["end"],
                    text=segment["text"].strip(),
                )
            )

        return TranscriptionResult(
            text=result["text"].strip(),
            language=result.get("language"),
            segments=segments,
            duration=segments[-1].end if segments else None,
        )
