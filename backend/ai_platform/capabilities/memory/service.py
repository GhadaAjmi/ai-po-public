# ai_platform/capabilities/memory/service.py
"""
Service d'acces a la memoire vectorielle (ChromaDB + Sentence
Transformers). Une collection par organisation (isolation multi-tenant).
Appele par le wrapper with_memory (ai_platform.shared.node_wrappers),
jamais directement par un agent metier.
"""

import os
from functools import lru_cache
from typing import Any, Optional

import chromadb
from chromadb.utils import embedding_functions

from ai_platform.capabilities.memory.schemas import MemoryDocument, MemoryQueryResult
CHROMA_HOST = os.environ.get("CHROMA_HOST", "localhost")
CHROMA_PORT = int(os.environ.get("CHROMA_PORT", "8001"))
EMBEDDING_MODEL_NAME = os.environ.get("AI_PLATFORM_EMBEDDING_MODEL", "all-MiniLM-L6-v2")


class MemoryServiceError(Exception):
    """Levee lorsque l'acces a la memoire vectorielle echoue."""


@lru_cache(maxsize=1)
def _client() -> chromadb.ClientAPI:
    return chromadb.HttpClient(host=CHROMA_HOST, port=CHROMA_PORT)


@lru_cache(maxsize=1)
def _embedding_fn():
    return embedding_functions.SentenceTransformerEmbeddingFunction(model_name=EMBEDDING_MODEL_NAME)


def get_collection(organization_id: str):
    try:
        return _client().get_or_create_collection(
            name=f"org_{organization_id}_context",
            embedding_function=_embedding_fn(),
        )
    except Exception as exc:
        raise MemoryServiceError(f"Collection memoire inaccessible pour {organization_id} : {exc}") from exc


def upsert_context(organization_id: str, doc_id: str, text: str, metadata: Optional[dict[str, Any]] = None) -> None:
    document = MemoryDocument(doc_id=doc_id, text=text, metadata=metadata or {})
    collection = get_collection(organization_id)
    try:
        collection.upsert(ids=[document.doc_id], documents=[document.text], metadatas=[document.metadata])
    except Exception as exc:
        raise MemoryServiceError(f"Echec indexation memoire pour {doc_id} : {exc}") from exc


def query_context(
    organization_id: str,
    query: str,
    n_results: int = 5,
    where: Optional[dict[str, Any]] = None,
) -> list[MemoryQueryResult]:
    collection = get_collection(organization_id)
    try:
        raw = collection.query(query_texts=[query], n_results=n_results, where=where)
    except Exception as exc:
        raise MemoryServiceError(f"Echec recherche memoire pour '{query}' : {exc}") from exc

    ids = (raw.get("ids") or [[]])[0]
    documents = (raw.get("documents") or [[]])[0]
    metadatas = (raw.get("metadatas") or [[]])[0]
    distances = (raw.get("distances") or [[]])[0] if raw.get("distances") else [None] * len(ids)

    return [
        MemoryQueryResult(doc_id=i, text=t, metadata=m or {}, distance=d)
        for i, t, m, d in zip(ids, documents, metadatas, distances)
    ]


def list_context(
    organization_id: str,
    where: Optional[dict[str, Any]] = None,
    limit: Optional[int] = None,
) -> list[MemoryQueryResult]:
    """
    Liste les entrees correspondant a `where`, sans recherche semantique
    (contrairement a query_context) -- utilise pour des statistiques
    reelles (total, repartition par kind) plutot que pour repondre a
    une question.
    """
    collection = get_collection(organization_id)
    try:
        raw = collection.get(where=where, limit=limit)
    except Exception as exc:
        raise MemoryServiceError(f"Echec listage memoire : {exc}") from exc

    ids = raw.get("ids") or []
    documents = raw.get("documents") or []
    metadatas = raw.get("metadatas") or []

    return [
        MemoryQueryResult(doc_id=i, text=t, metadata=m or {}, distance=None)
        for i, t, m in zip(ids, documents, metadatas)
    ]


def delete_context(organization_id: str, doc_id: str) -> None:
    collection = get_collection(organization_id)
    try:
        collection.delete(ids=[doc_id])
    except Exception as exc:
        raise MemoryServiceError(f"Echec suppression memoire pour {doc_id} : {exc}") from exc