from pathlib import Path

from ai_platform.capabilities.voice_assistant.recording.schemas import (
    AudioInput,
)


class AudioValidationError(Exception):
    """
    Exception levee lorsqu'un fichier audio est invalide.
    """

    pass


class AudioRecordingService:
    """
    Service responsable de la validation du fichier audio.
    """

    ALLOWED_CONTENT_TYPES = {
        "audio/wav",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/webm",
        "audio/ogg",
        "audio/flac",
    }

    MAX_FILE_SIZE = 500 * 1024 * 1024

    def validate(self, audio: AudioInput) -> bool:
        """
        Valide le fichier audio.

        Retourne True si le fichier est valide.
        Leve une exception sinon.
        """

        # Verification du type MIME
        if audio.audio_content_type not in self.ALLOWED_CONTENT_TYPES:
            raise AudioValidationError(
                f"Type audio non supporte : "
                f"{audio.audio_content_type}"
            )

        # Verification de la taille
        if audio.audio_size > self.MAX_FILE_SIZE:
            raise AudioValidationError(
                "Le fichier audio depasse la taille maximale autorisee."
            )

        # Verification de l'existence du fichier
        audio_path = Path(audio.audio_path)

        if not audio_path.exists():
            raise AudioValidationError(
                f"Le fichier audio n'existe pas : {audio.audio_path}"
            )

        # Verification que le chemin correspond bien a un fichier
        if not audio_path.is_file():
            raise AudioValidationError(
                "Le chemin fourni ne correspond pas a un fichier."
            )

        return True
