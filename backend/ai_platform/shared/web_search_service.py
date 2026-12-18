# ai_platform/shared/web_search_service.py
"""
Service de recherche web, utilise par les agents ayant besoin
d'information externe en temps reel (Market Insight Agent en premier
lieu). Isole comme llm_client.py : responsabilite unique, testable
independamment, remplacable sans toucher aux agents appelants.
"""

import os
from typing import TypedDict

import requests

TAVILY_API_KEY = os.environ.get("TAVILY_API_KEY", "")
TAVILY_API_URL = "https://api.tavily.com/search"
REQUEST_TIMEOUT_SECONDS = int(os.environ.get("AI_PLATFORM_WEB_SEARCH_TIMEOUT", "20"))


class WebSearchError(Exception):
    """Levee lorsque la recherche web echoue ou est mal configuree."""


class WebSearchResult(TypedDict):
    title: str
    url: str
    snippet: str


def web_search(query: str, max_results: int = 5) -> list[WebSearchResult]:
    """
    Execute une recherche web et retourne des resultats structures.
    Leve WebSearchError si la cle API est absente ou si l'appel echoue.
    Ne leve jamais d'exception pour "aucun resultat" : liste vide.
    """

    if not TAVILY_API_KEY:
        raise WebSearchError(
            "TAVILY_API_KEY absente : impossible d'effectuer une recherche web."
        )

    payload = {
        "api_key": TAVILY_API_KEY,
        "query": query,
        "max_results": max_results,
        "search_depth": "basic",
    }

    try:
        response = requests.post(TAVILY_API_URL, json=payload, timeout=REQUEST_TIMEOUT_SECONDS)
        response.raise_for_status()
    except requests.RequestException as exc:
        raise WebSearchError(f"Erreur appel recherche web pour '{query}' : {exc}") from exc

    try:
        data = response.json()
    except ValueError as exc:
        raise WebSearchError(f"Reponse recherche web invalide pour '{query}' : {exc}") from exc

    return [
        {
            "title": item.get("title", ""),
            "url": item.get("url", ""),
            "snippet": item.get("content", ""),
        }
        for item in data.get("results", [])
    ]


def web_search_multi(queries: list[str], max_results_per_query: int = 4) -> list[WebSearchResult]:
    """
    Lance plusieurs recherches et deduplique par URL. Une requete qui
    echoue n'interrompt pas les autres.
    """
    seen_urls: set[str] = set()
    combined: list[WebSearchResult] = []

    for query in queries:
        try:
            results = web_search(query, max_results=max_results_per_query)
        except WebSearchError:
            continue

        for result in results:
            if result["url"] and result["url"] not in seen_urls:
                seen_urls.add(result["url"])
                combined.append(result)

    return combined