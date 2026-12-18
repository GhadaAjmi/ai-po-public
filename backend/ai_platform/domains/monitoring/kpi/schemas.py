# ai_platform/domains/monitoring/kpi/schemas.py
from typing import List

from pydantic import BaseModel, Field


class KpiExtraction(BaseModel):
    name: str
    value: str = Field(description="Valeur formattee, ex: '72%', '8.5 pts/sprint' -- reprise TELLE QUELLE des metriques fournies, jamais inventee")
    trend: str = Field(default="", description="Courte lecture : en hausse, stable, a surveiller...")


class KpiResult(BaseModel):
    kpis: List[KpiExtraction] = Field(default_factory=list)
