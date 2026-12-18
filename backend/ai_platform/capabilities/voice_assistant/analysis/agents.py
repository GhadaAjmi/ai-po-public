"""
Sous-agents d'analyse invoques par l'orchestrateur LangGraph apres la
transcription. Utilise desormais le client LLM partage
(ai_platform.shared.llm_client, base sur LangChain) plutot qu'une
copie locale.
"""

from ai_platform.shared.llm_client import extract_structured
from ai_platform.capabilities.voice_assistant.analysis.schemas import (
    ActionsExtractionResult,
    DecisionsExtractionResult,
    InsightsExtractionResult,
    ParticipantsExtractionResult,
    RecommendationsExtractionResult,
    SummaryExtraction,
)

_CONTEXT_TEMPLATE = """Reunion : {title}
Type : {meeting_type}
Objectifs : {objectives}

Transcript complet :
\"\"\"
{transcript}
\"\"\"
"""


def _build_context(state: dict) -> str:
    return _CONTEXT_TEMPLATE.format(
        title=state.get("meeting_title") or "N/A",
        meeting_type=state.get("meeting_type") or "N/A",
        objectives=state.get("meeting_objectives") or "N/A",
        transcript=state.get("transcript") or "",
    )


def run_participants_agent(state: dict) -> ParticipantsExtractionResult:
    system = (
        "Tu es un agent specialise dans l'identification des intervenants "
        "d'une reunion a partir de sa transcription. Identifie chaque "
        "intervenant distinct mentionne ou clairement identifiable, son "
        "role probable, et s'il semble externe a l'equipe projet. Ne jamais "
        "inventer un participant qui n'apparait pas dans le transcript."
    )
    return extract_structured(system, _build_context(state), ParticipantsExtractionResult)


def run_summary_agent(state: dict) -> SummaryExtraction:
    system = (
        "Tu es un agent de synthese de reunions produit/agile. Redige un "
        "resume executif concis (3 a 6 phrases), liste les points cles, les "
        "risques identifies et les questions restees ouvertes. Reste "
        "factuel et base-toi uniquement sur le transcript fourni."
    )
    return extract_structured(system, _build_context(state), SummaryExtraction)


def run_decisions_agent(state: dict) -> DecisionsExtractionResult:
    system = (
        "Tu es un agent charge d'extraire les decisions explicitement "
        "prises pendant la reunion. Pour chaque decision, precise son "
        "contexte, qui l'a prise si mentionne, et la justification si elle "
        "est donnee. N'invente aucune decision qui ne serait pas clairement "
        "actee dans le transcript. Si aucune decision n'a ete prise, "
        "retourne une liste vide."
    )
    return extract_structured(system, _build_context(state), DecisionsExtractionResult)


def run_actions_agent(state: dict) -> ActionsExtractionResult:
    system = (
        "Tu es un agent charge d'extraire les actions (taches a realiser) "
        "mentionnees dans la reunion, avec un titre court, une description, "
        "l'assigne si mentionne, une echeance au format YYYY-MM-DD si "
        "mentionnee (sinon null), et une priorite (1_LOW, 2_MEDIUM, 3_HIGH "
        "ou 4_CRITICAL) estimee a partir du ton et de l'urgence exprimes."
    )
    return extract_structured(system, _build_context(state), ActionsExtractionResult)


def run_insights_agent(state: dict) -> InsightsExtractionResult:
    system = (
        "Tu es un agent d'analyse produit. Identifie les insights "
        "importants (besoins exprimes, risques, blocages, opportunites, "
        "dependances, evolutions de perimetre, retours des parties "
        "prenantes) en categorisant chacun (REQUIREMENT, RISK, BLOCKER, "
        "OPPORTUNITY, DEPENDENCY, SCOPE, STAKEHOLDER ou FEEDBACK) et en "
        "citant dans le champ evidence l'extrait du transcript qui le "
        "justifie."
    )
    return extract_structured(system, _build_context(state), InsightsExtractionResult)


def run_recommendations_agent(state: dict) -> RecommendationsExtractionResult:
    system = (
        "Tu es un agent conseil pour Product Owners. A partir du "
        "transcript de la reunion, formule des recommandations concretes "
        "et actionnables (categories : BACKLOG, STAKEHOLDER, DISCOVERY, "
        "DELIVERY, RISK, DOCUMENTATION, PROCESS, TECHNOLOGY), avec une "
        "priorite (1_LOW a 4_CRITICAL) et l'impact attendu si elles sont "
        "suivies."
    )
    return extract_structured(system, _build_context(state), RecommendationsExtractionResult)