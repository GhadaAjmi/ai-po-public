# ai_platform/capabilities/memory/schemas.py
"""
Schemas Pydantic du capability Memory (RAG). Aucune dependance Django.
"""

from typing import Any, Optional

from pydantic import BaseModel, Field


class MemoryDocument(BaseModel):
    doc_id: str = Field(min_length=1)
    text: str = Field(min_length=1)
    metadata: dict[str, Any] = Field(default_factory=dict)


class MemoryQueryResult(BaseModel):
    doc_id: str
    text: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    distance: Optional[float] = None