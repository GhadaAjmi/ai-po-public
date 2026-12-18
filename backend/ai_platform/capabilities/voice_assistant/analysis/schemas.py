"""
Schemas Pydantic des sorties structurees de chaque sous-agent d'analyse.

Les enums ci-dessous reprennent EXACTEMENT les valeurs des
`models.TextChoices` cote Django (apps/meetings/models.py) afin que la
sortie d'un agent puisse etre persistee directement, sans mapping
supplementaire.
"""

from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field


# ============================================================
# PARTICIPANTS
# ============================================================

class ParticipantRoleEnum(str, Enum):
    OWNER = "OWNER"
    FACILITATOR = "FACILITATOR"
    SCRIBE = "SCRIBE"
    ATTENDEE = "ATTENDEE"
    STAKEHOLDER = "STAKEHOLDER"
    GUEST = "GUEST"


class ParticipantExtraction(BaseModel):
    display_name: str = Field(description="Nom ou identifiant de l'intervenant tel qu'il apparait dans le transcript")
    role: ParticipantRoleEnum = ParticipantRoleEnum.ATTENDEE
    is_external: bool = Field(default=False, description="True si l'intervenant ne semble pas faire partie de l'equipe projet")
    detection_confidence: float = Field(ge=0.0, le=1.0, default=0.5)


class ParticipantsExtractionResult(BaseModel):
    participants: List[ParticipantExtraction] = Field(default_factory=list)


# ============================================================
# RESUME
# ============================================================

class SummaryExtraction(BaseModel):
    executive_summary: str = Field(description="Resume executif en 3 a 6 phrases")
    key_points: List[str] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    open_questions: List[str] = Field(default_factory=list)
    confidence: float = Field(ge=0.0, le=1.0, default=0.5)


# ============================================================
# DECISIONS
# ============================================================

class DecisionExtraction(BaseModel):
    text: str = Field(description="Enonce de la decision prise")
    context: str = ""
    made_by: str = Field(default="", description="Nom de la personne ayant pris la decision, si mentionne")
    rationale: str = ""
    confidence: float = Field(ge=0.0, le=1.0, default=0.5)


class DecisionsExtractionResult(BaseModel):
    decisions: List[DecisionExtraction] = Field(default_factory=list)


# ============================================================
# ACTIONS
# ============================================================

class ActionPriorityEnum(str, Enum):
    LOW = "1_LOW"
    MEDIUM = "2_MEDIUM"
    HIGH = "3_HIGH"
    CRITICAL = "4_CRITICAL"


class ActionExtraction(BaseModel):
    title: str
    description: str = ""
    assignee_name: str = Field(default="", description="Nom de la personne assignee, si mentionne")
    due_date: Optional[str] = Field(default=None, description="Echeance au format YYYY-MM-DD si mentionnee, sinon null")
    priority: ActionPriorityEnum = ActionPriorityEnum.MEDIUM
    confidence: float = Field(ge=0.0, le=1.0, default=0.5)


class ActionsExtractionResult(BaseModel):
    actions: List[ActionExtraction] = Field(default_factory=list)


# ============================================================
# INSIGHTS
# ============================================================

class InsightCategoryEnum(str, Enum):
    REQUIREMENT = "REQUIREMENT"
    RISK = "RISK"
    BLOCKER = "BLOCKER"
    OPPORTUNITY = "OPPORTUNITY"
    DEPENDENCY = "DEPENDENCY"
    SCOPE = "SCOPE"
    STAKEHOLDER = "STAKEHOLDER"
    FEEDBACK = "FEEDBACK"


class InsightExtraction(BaseModel):
    category: InsightCategoryEnum
    title: str
    description: str
    evidence: str = Field(default="", description="Extrait du transcript justifiant l'insight")
    confidence: float = Field(ge=0.0, le=1.0, default=0.5)


class InsightsExtractionResult(BaseModel):
    insights: List[InsightExtraction] = Field(default_factory=list)


# ============================================================
# RECOMMANDATIONS
# ============================================================

class RecommendationCategoryEnum(str, Enum):
    BACKLOG = "BACKLOG"
    STAKEHOLDER = "STAKEHOLDER"
    DISCOVERY = "DISCOVERY"
    DELIVERY = "DELIVERY"
    RISK = "RISK"
    DOCUMENTATION = "DOCUMENTATION"
    PROCESS = "PROCESS"
    TECHNOLOGY = "TECHNOLOGY"


class RecommendationPriorityEnum(str, Enum):
    LOW = "1_LOW"
    MEDIUM = "2_MEDIUM"
    HIGH = "3_HIGH"
    CRITICAL = "4_CRITICAL"


class RecommendationExtraction(BaseModel):
    category: RecommendationCategoryEnum
    priority: RecommendationPriorityEnum = RecommendationPriorityEnum.MEDIUM
    title: str
    description: str
    impact: str = ""
    confidence: float = Field(ge=0.0, le=1.0, default=0.5)


class RecommendationsExtractionResult(BaseModel):
    recommendations: List[RecommendationExtraction] = Field(default_factory=list)
