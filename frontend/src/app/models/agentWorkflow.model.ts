// frontend/src/app/features/agents/models/agent-workflow.model.ts

import { AgentType } from "./agentType.model";


/**
 * Statut du workflow
 */
export enum WorkflowStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

/**
 * Étape d'un workflow
 */
export interface WorkflowStep {
  id: string;
  agentId: string;
  input: string;
  output?: string;
  status: WorkflowStatus;
  order: number;
}

/**
 * Workflow complet
 */
export interface AgentWorkflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  status: WorkflowStatus;
  createdAt: Date;
  completedAt?: Date;
  error?: string;
}

/**
 * Workflow pré-défini pour la création d'un backlog complet
 */
export const BACKLOG_WORKFLOW: AgentWorkflow = {
  id: 'backlog-workflow',
  name: 'Création de backlog complet',
  description: 'Workflow complet pour générer un backlog à partir d\'un besoin client',
  steps: [
    {
      id: 'step-1',
      agentId: AgentType.DISCOVERY,
      input: 'Analyser le besoin client',
      status: WorkflowStatus.PENDING,
      order: 1
    },
    {
      id: 'step-2',
      agentId: AgentType.VOC,
      input: 'Identifier les besoins clients',
      status: WorkflowStatus.PENDING,
      order: 2
    },
    {
      id: 'step-3',
      agentId: AgentType.REQUIREMENTS,
      input: 'Générer les exigences fonctionnelles',
      status: WorkflowStatus.PENDING,
      order: 3
    },
    {
      id: 'step-4',
      agentId: AgentType.NFR,
      input: 'Générer les exigences non-fonctionnelles',
      status: WorkflowStatus.PENDING,
      order: 4
    },
    {
      id: 'step-5',
      agentId: AgentType.BACKLOG,
      input: 'Créer les user stories',
      status: WorkflowStatus.PENDING,
      order: 5
    },
    {
      id: 'step-6',
      agentId: AgentType.PRIORITIZATION,
      input: 'Prioriser le backlog',
      status: WorkflowStatus.PENDING,
      order: 6
    },
    {
      id: 'step-7',
      agentId: AgentType.DEPENDENCY,
      input: 'Analyser les dépendances',
      status: WorkflowStatus.PENDING,
      order: 7
    }
  ],
  status: WorkflowStatus.PENDING,
  createdAt: new Date()
};