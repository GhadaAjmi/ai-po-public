from typing import Any, Dict

from langgraph.graph import END, StateGraph

from ai_platform.shared.llm_client import LLMExtractionError
from ai_platform.shared.routing import make_handle_failure_node, route_on_error

from ai_platform.capabilities.voice_assistant.state import VoiceAssistantState
from ai_platform.capabilities.voice_assistant.recording.schemas import AudioInput
from ai_platform.capabilities.voice_assistant.recording.service import AudioRecordingService
from ai_platform.capabilities.voice_assistant.transcription.service import transcribe_audio
from ai_platform.capabilities.voice_assistant.analysis.agents import (
    run_actions_agent,
    run_decisions_agent,
    run_insights_agent,
    run_participants_agent,
    run_recommendations_agent,
    run_summary_agent,
)

audio_recording_service = AudioRecordingService()


def validate_audio_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        audio = AudioInput(
            meeting_id=state["meeting_id"],
            audio_path=state["audio_path"],
            audio_filename=state["audio_filename"],
            audio_content_type=state["audio_content_type"],
            audio_size=state["audio_size"],
        )
        audio_recording_service.validate(audio)
        return {"status": "AUDIO_VALIDATED"}
    except Exception as exc:
        return {"status": "FAILED", "error": f"Erreur validation audio : {str(exc)}"}


def transcribe_audio_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = transcribe_audio(audio_path=state["audio_path"])
        return {
            "transcript": result.text,
            "language": result.language,
            "segments": [segment.model_dump() for segment in result.segments],
            "status": "TRANSCRIBED",
        }
    except Exception as exc:
        return {"status": "FAILED", "error": f"Erreur transcription : {str(exc)}"}


def extract_participants_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = run_participants_agent(state)
        return {"participants": [p.model_dump() for p in result.participants], "status": "PARTICIPANTS_EXTRACTED"}
    except LLMExtractionError as exc:
        return {"status": "FAILED", "error": f"Erreur extraction participants : {str(exc)}"}


def generate_summary_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = run_summary_agent(state)
        return {"summary": result.model_dump(), "status": "SUMMARIZED"}
    except LLMExtractionError as exc:
        return {"status": "FAILED", "error": f"Erreur generation resume : {str(exc)}"}


def extract_decisions_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = run_decisions_agent(state)
        return {"decisions": [d.model_dump() for d in result.decisions], "status": "DECISIONS_EXTRACTED"}
    except LLMExtractionError as exc:
        return {"status": "FAILED", "error": f"Erreur extraction decisions : {str(exc)}"}


def extract_actions_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = run_actions_agent(state)
        return {"actions": [a.model_dump() for a in result.actions], "status": "ACTIONS_EXTRACTED"}
    except LLMExtractionError as exc:
        return {"status": "FAILED", "error": f"Erreur extraction actions : {str(exc)}"}


def extract_insights_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = run_insights_agent(state)
        return {"insights": [i.model_dump() for i in result.insights], "status": "INSIGHTS_EXTRACTED"}
    except LLMExtractionError as exc:
        return {"status": "FAILED", "error": f"Erreur extraction insights : {str(exc)}"}


def extract_recommendations_node(state: VoiceAssistantState) -> Dict[str, Any]:
    try:
        result = run_recommendations_agent(state)
        return {"recommendations": [r.model_dump() for r in result.recommendations], "status": "ANALYZED"}
    except LLMExtractionError as exc:
        return {"status": "FAILED", "error": f"Erreur extraction recommandations : {str(exc)}"}


handle_failure_node = make_handle_failure_node("voice_assistant")


def build_voice_assistant_graph():
    graph = StateGraph(VoiceAssistantState)

    graph.add_node("validate_audio", validate_audio_node)
    graph.add_node("transcribe_audio", transcribe_audio_node)
    graph.add_node("extract_participants", extract_participants_node)
    graph.add_node("generate_summary", generate_summary_node)
    graph.add_node("extract_decisions", extract_decisions_node)
    graph.add_node("extract_actions", extract_actions_node)
    graph.add_node("extract_insights", extract_insights_node)
    graph.add_node("extract_recommendations", extract_recommendations_node)
    graph.add_node("handle_failure", handle_failure_node)

    graph.set_entry_point("validate_audio")

    graph.add_conditional_edges("validate_audio", route_on_error, {"continue": "transcribe_audio", "failure": "handle_failure"})
    graph.add_conditional_edges("transcribe_audio", route_on_error, {"continue": "extract_participants", "failure": "handle_failure"})
    graph.add_conditional_edges("extract_participants", route_on_error, {"continue": "generate_summary", "failure": "handle_failure"})
    graph.add_conditional_edges("generate_summary", route_on_error, {"continue": "extract_decisions", "failure": "handle_failure"})
    graph.add_conditional_edges("extract_decisions", route_on_error, {"continue": "extract_actions", "failure": "handle_failure"})
    graph.add_conditional_edges("extract_actions", route_on_error, {"continue": "extract_insights", "failure": "handle_failure"})
    graph.add_conditional_edges("extract_insights", route_on_error, {"continue": "extract_recommendations", "failure": "handle_failure"})

    graph.add_edge("extract_recommendations", END)
    graph.add_edge("handle_failure", END)

    return graph.compile()


voice_assistant_graph = build_voice_assistant_graph()


def process_audio(
    meeting_id: str,
    audio_path: str,
    audio_filename: str,
    audio_content_type: str,
    audio_size: int,
    meeting_title: str = "",
    meeting_type: str = "",
    meeting_objectives: str = "",
) -> VoiceAssistantState:
    initial_state: VoiceAssistantState = {
        "meeting_id": meeting_id,
        "audio_path": audio_path,
        "audio_filename": audio_filename,
        "audio_content_type": audio_content_type,
        "audio_size": audio_size,
        "meeting_title": meeting_title,
        "meeting_type": meeting_type,
        "meeting_objectives": meeting_objectives,
        "status": "PENDING",
    }
    return voice_assistant_graph.invoke(initial_state)