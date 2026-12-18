from typing import Any, Dict, List, Optional, TypedDict


class VoiceAssistantState(TypedDict, total=False):
    """
    Etat global du workflow Voice Assistant.

    Le state circule entre les noeuds LangGraph.
    Chaque noeud lit certaines informations et ajoute/modifie d'autres
    informations. Il ne contient QUE des types simples (str, float, dict,
    list) afin de rester serialisable et de ne pas dependre de Django.
    """

    # ------------------------------------------------------------------
    # Entree (fournie par apps.meetings avant l'appel a process_audio)
    # ------------------------------------------------------------------
    meeting_id: str

    audio_path: Optional[str]
    audio_filename: Optional[str]
    audio_content_type: Optional[str]
    audio_size: Optional[int]

    # Contexte de la reunion, utile aux sous-agents d'analyse pour
    # mieux cadrer leurs extractions (facultatif mais recommande)
    meeting_title: Optional[str]
    meeting_type: Optional[str]
    meeting_objectives: Optional[str]

    # ------------------------------------------------------------------
    # Sortie de la transcription (node transcribe_audio)
    # ------------------------------------------------------------------
    transcript: Optional[str]
    language: Optional[str]
    segments: Optional[List[Dict[str, Any]]]

    # ------------------------------------------------------------------
    # Sorties des sous-agents d'analyse (orchestrateur)
    # Chaque champ est une liste/dict de donnees "brutes" (dict Python),
    # deja au format attendu par la couche de persistance Django.
    # ------------------------------------------------------------------
    participants: Optional[List[Dict[str, Any]]]
    summary: Optional[Dict[str, Any]]
    decisions: Optional[List[Dict[str, Any]]]
    actions: Optional[List[Dict[str, Any]]]
    insights: Optional[List[Dict[str, Any]]]
    recommendations: Optional[List[Dict[str, Any]]]

    # ------------------------------------------------------------------
    # Pilotage du workflow
    # ------------------------------------------------------------------
    status: str
    error: Optional[str]
