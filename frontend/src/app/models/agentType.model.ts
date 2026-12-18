// frontend/src/app/features/agents/models/agent.model.ts

/**
 * Type d'agent IA
 */
export enum AgentType {
  ORCHESTRATOR = 'ORCHESTRATOR',
  DISCOVERY = 'DISCOVERY',
  BACKLOG = 'BACKLOG',
  PRIORITIZATION = 'PRIORITIZATION',
  VOC = 'VOC',
  MARKET = 'MARKET',
  REQUIREMENTS = 'REQUIREMENTS',
  NFR = 'NFR',
  VALUE = 'VALUE',
  DEPENDENCY = 'DEPENDENCY',
  ROADMAP = 'ROADMAP',
  SPRINT = 'SPRINT',
  UAT = 'UAT',
  RELEASE = 'RELEASE',
  KPI = 'KPI',
  ADOPTION = 'ADOPTION',
  RISK = 'RISK',
  FEEDBACK = 'FEEDBACK'
}

/**
 * Statut d'un agent
 */
export enum AgentStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  PAUSED = 'PAUSED'
}

/**
 * Réponse d'un agent
 */
export interface AgentResponse {
  agent: string;
  data: any;
  summary: string;
  status: AgentStatus;
  timestamp: Date;
  latency?: number;
}