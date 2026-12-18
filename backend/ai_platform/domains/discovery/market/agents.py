# ai_platform/domains/discovery/market/agents.py
"""
Market Insight Agent. Pipeline en deux temps explicite : recherche web
puis extraction structuree, combinee au contexte interne deja capture
par capture_intake_node (intake_brief). Validation anti-hallucination :
toute URL citee par le LLM doit appartenir aux resultats reellement
recuperes, sinon l'item est rejete.
"""

from ai_platform.domains.discovery.market.schemas import (
    MarketCompetitorExtraction,
    MarketInsightExtractionResult,
    MarketTrendExtraction,
    SourceType,
)
from ai_platform.shared.llm_client import extract_structured
from ai_platform.shared.web_search_service import WebSearchError, web_search_multi

# ai_platform/domains/discovery/market/agents.py — SYSTEM_PROMPT mis a jour

SYSTEM_PROMPT = (
    "Tu es le Market Insight Agent d'un assistant Product Owner. A partir "
    "des extraits de recherche web et des documents internes fournis, "
    "identifie les tendances marche et etablis un benchmark structure des "
    "concurrents pertinents pour ce projet. Pour chaque concurrent, "
    "precise : son positionnement (direct si meme probleme/cible, indirect "
    "si probleme adjacent, substitute si alternative non-produit comme un "
    "processus manuel), son segment cible, son modele de prix si "
    "identifiable (sinon 'inconnu'), ses points forts et points faibles "
    "observes. Pour CHAQUE tendance et CHAQUE concurrent, tu DOIS citer sa "
    "source exacte : si l'information vient d'un extrait web, "
    "source_type='WEB' et source_reference doit etre EXACTEMENT l'URL "
    "fournie dans le contexte, copiee telle quelle -- jamais inventee. "
    "Si un champ n'a pas d'information disponible dans le contexte fourni, "
    "utilise une valeur par defaut honnete ('inconnu', liste vide) plutot "
    "que d'inventer."
)


def _build_search_queries(project_name: str, project_objectives: str) -> list[str]:
    """
    N'utilise JAMAIS project_name seul dans une requete : c'est un nom
    interne arbitraire, pas un descripteur de marche -- s'il entre en
    collision avec un produit/marque existant sans rapport (ex: un
    projet nomme "StageConnect" retournant des resultats sur du materiel
    audio de scene), Tavily renvoie des resultats hors-sujet que l'agent
    citera comme "concurrents" reels. project_objectives (la vraie
    description du domaine metier) est la seule base fiable ; project_name
    ne sert que de repli si project_objectives est vide.
    """
    domain = (project_objectives or project_name).strip()
    if not domain:
        return []
    return [
        f"{domain} tendances marche",
        f"{domain} concurrents alternatives solutions existantes",
    ]


def _build_web_context(results: list[dict]) -> str:
    if not results:
        return "Aucun resultat de recherche web disponible."
    blocks = [f"URL: {r['url']}\nTitre: {r['title']}\nExtrait: {r['snippet']}" for r in results]
    return "\n\n".join(blocks)


def _filter_hallucinated_web_sources(
    result: MarketInsightExtractionResult,
    fetched_urls: set[str],
) -> MarketInsightExtractionResult:
    def is_valid(item) -> bool:
        if item.source_type == SourceType.WEB:
            return item.source_reference in fetched_urls
        return True

    return MarketInsightExtractionResult(
        trends=[t for t in result.trends if is_valid(t)],
        competitors=[c for c in result.competitors if is_valid(c)],
    )


def run_market_insight_agent(state: dict) -> MarketInsightExtractionResult:
    project_name = state.get("project_name", "")
    project_objectives = state.get("project_objectives", "")
    intake_brief = state.get("intake_brief") or "Aucun document/contexte interne fourni pour ce cycle."

    queries = _build_search_queries(project_name, project_objectives)

    try:
        web_results = web_search_multi(queries)
    except WebSearchError:
        web_results = []

    fetched_urls = {r["url"] for r in web_results}

    user_prompt = (
        f"Projet : {project_name}\nObjectifs : {project_objectives}\n\n"
        f"--- Resultats de recherche web ---\n{_build_web_context(web_results)}\n\n"
        f"--- Documents/contexte interne (intake) ---\n{intake_brief}"
    )

    raw_result = extract_structured(SYSTEM_PROMPT, user_prompt, MarketInsightExtractionResult)

    return _filter_hallucinated_web_sources(raw_result, fetched_urls)