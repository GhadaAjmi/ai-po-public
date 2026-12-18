# ai_platform/shared/llm_client.py
"""
Client LLM generique pour l'extraction de donnees structurees et le chat
conversationnel, partage par tous les domaines de l'orchestrateur Product
Owner (ai_platform/domains/*) et par le Voice Assistant.

Bati sur LangChain (langchain-ollama) : ChatOllama pilote l'appel au
modele local Llama3 via Ollama, et with_structured_output() contraint
la sortie au schema JSON du modele Pydantic attendu -- LangChain se
charge de construire le schema, d'appeler Ollama et de parser/valider
la reponse en une instance Pydantic, a la place du JSON manuel utilise
auparavant.
"""

import logging
import os
from functools import lru_cache
from typing import Type, TypeVar

from langchain_ollama import ChatOllama
from pydantic import BaseModel

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
DEFAULT_MODEL = os.environ.get("AI_PLATFORM_LLM_MODEL", "llama3")
REQUEST_TIMEOUT_SECONDS = int(os.environ.get("AI_PLATFORM_LLM_TIMEOUT", "300"))

# Injectee automatiquement autour du system_prompt de CHAQUE agent (voir
# extract_structured/chat_completion) -- une seule source de verite pour
# la contrainte de langue, plutot que de repeter la consigne dans les ~25
# fichiers agents.py. Repetee en tete ET en fin de prompt : un modele
# local de 8B quantifie suit peu fiablement une consigne noyee au milieu
# d'un long paragraphe (constate empiriquement sur le Market Insight
# Agent, dont la premiere version -- consigne unique, en milieu de
# prompt -- n'a pas suffi a eviter une sortie en anglais).
_FRENCH_DIRECTIVE_HEAD = (
    "IMPORTANT : tu dois rediger TOUTE ta reponse (tous les champs "
    "textuels) EN FRANCAIS, meme si le contexte fourni ci-dessous "
    "(extraits web, documents, transcript, donnees d'un autre agent...) "
    "est dans une autre langue. Traduis systematiquement en francais "
    "toute information trouvee dans une autre langue avant de l'ecrire. "
    "Seuls les identifiants techniques (URL, valeurs d'enum, ID) restent "
    "inchanges.\n\n"
)
_FRENCH_DIRECTIVE_TAIL = (
    "\n\nRAPPEL FINAL : reponds entierement en francais, quelle que soit "
    "la langue des sources fournies."
)


def _with_french_directive(system_prompt: str) -> str:
    return f"{_FRENCH_DIRECTIVE_HEAD}{system_prompt}{_FRENCH_DIRECTIVE_TAIL}"


class LLMChatError(Exception):
    """Levee lorsque l'appel LLM conversationnel echoue."""


class LLMExtractionError(Exception):
    """Levee lorsque l'appel LLM echoue ou que la sortie est invalide."""


@lru_cache(maxsize=8)
def _chat_model(model: str, temperature: float) -> ChatOllama:
    """
    Un ChatOllama par couple (model, temperature) -- reutilise entre
    tous les appels pour eviter de recreer un client a chaque agent.
    """
    return ChatOllama(
        model=model,
        base_url=OLLAMA_HOST,
        temperature=temperature,
        timeout=REQUEST_TIMEOUT_SECONDS,
    )


def extract_structured(
    system_prompt: str,
    user_prompt: str,
    output_model: Type[T],
    model: str = DEFAULT_MODEL,
    temperature: float = 0.1,
) -> T:
    """
    Appelle Llama3 (via Ollama, orchestre par LangChain) avec une sortie
    contrainte au schema JSON du modele Pydantic `output_model`, et
    retourne directement l'instance validee par LangChain.
    """
    agent_name = output_model.__name__
    system_prompt = _with_french_directive(system_prompt)

    logger.info(
        f"🤖 [{agent_name}] Appel LLM structure -- model={model} temperature={temperature} "
        f"| system_prompt[:150]={system_prompt[:150]!r} | user_prompt[:200]={user_prompt[:200]!r}"
    )
    logger.debug(f"🤖 [{agent_name}] system_prompt complet:\n{system_prompt}")
    logger.debug(f"🤖 [{agent_name}] user_prompt complet:\n{user_prompt}")

    structured_llm = _chat_model(model, temperature).with_structured_output(
        output_model, method="json_schema"
    )

    try:
        result = structured_llm.invoke([
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ])
    except Exception as exc:
        logger.warning(f"❌ [{agent_name}] Echec appel Llama3/Ollama : {exc}")
        raise LLMExtractionError(
            f"Erreur appel Llama3/Ollama ({output_model.__name__}) : {exc}"
        ) from exc

    if not isinstance(result, output_model):
        logger.warning(
            f"❌ [{agent_name}] Sortie invalide : type inattendu {type(result).__name__}"
        )
        raise LLMExtractionError(
            f"Sortie Llama3 invalide pour {output_model.__name__} : "
            f"type inattendu {type(result).__name__}"
        )

    logger.info(f"✅ [{agent_name}] Sortie recue : {result.model_dump()}")

    return result


def chat_completion(
    system_prompt: str,
    messages: list[dict],
    model: str = DEFAULT_MODEL,
    temperature: float = 0.4,
) -> str:
    """
    Appel conversationnel en texte libre (pas de sortie JSON contrainte,
    contrairement a extract_structured). `messages` est l'historique de
    la conversation : [{"role": "user"|"assistant", "content": "..."}].
    Retourne le texte de la reponse.
    """
    llm = _chat_model(model, temperature)
    system_prompt = _with_french_directive(system_prompt)

    logger.info(
        f"💬 Appel LLM chat -- model={model} temperature={temperature} "
        f"messages={len(messages)} | system_prompt[:150]={system_prompt[:150]!r}"
    )
    logger.debug(f"💬 system_prompt complet:\n{system_prompt}")
    logger.debug(f"💬 messages complets:\n{messages}")

    try:
        response = llm.invoke([{"role": "system", "content": system_prompt}, *messages])
    except Exception as exc:
        logger.warning(f"❌ Echec appel Llama3/Ollama (chat) : {exc}")
        raise LLMChatError(f"Erreur appel Llama3/Ollama (chat) : {exc}") from exc

    content = response.content
    if not isinstance(content, str):
        logger.warning(f"❌ Reponse chat non textuelle : {type(content).__name__}")
        raise LLMChatError(f"Reponse Ollama inattendue (chat) : contenu non textuel ({type(content).__name__})")

    logger.info(f"✅ Reponse chat recue ({len(content)} caracteres) : {content[:300]!r}")

    return content
