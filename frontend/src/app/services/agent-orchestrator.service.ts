// frontend/src/app/features/agents/services/agent-orchestrator.service.ts

import { Injectable } from '@angular/core';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { AgentResponse, AgentStatus } from '../models/agentType.model';
import { WorkflowStatus, AgentWorkflow } from '../models/agentWorkflow.model';


@Injectable({
  providedIn: 'root'
})
export class AgentOrchestratorService {

  // État du workflow
  private workflowStatusSubject = new BehaviorSubject<WorkflowStatus>(WorkflowStatus.PENDING);
  workflowStatus$ = this.workflowStatusSubject.asObservable();

  /**
   * Exécute un workflow complet avec plusieurs agents
   * Version simplifiée pour le POC
   */
  executeWorkflow(workflow: AgentWorkflow): Observable<AgentResponse[]> {
    this.workflowStatusSubject.next(WorkflowStatus.RUNNING);

    // Simuler l'exécution du workflow
    const responses: AgentResponse[] = workflow.steps.map((step, index) => ({
      agent: step.agentId,
      data: {
        step: index + 1,
        input: step.input,
        result: `Résultat généré pour l'étape ${index + 1}`
      },
      summary: `Étape ${index + 1} terminée : ${step.input}`,
      status: AgentStatus.COMPLETED,
      timestamp: new Date(),
      latency: Math.random() * 500 + 100
    }));

    // Simuler un délai de traitement
    return of(responses).pipe(
      delay(2000),
      map(result => {
        this.workflowStatusSubject.next(WorkflowStatus.COMPLETED);
        return result;
      })
    );
  }

  /**
   * Récupère le statut du workflow
   */
  getWorkflowStatus(): WorkflowStatus {
    return this.workflowStatusSubject.value;
  }

  /**
   * Annule le workflow en cours
   */
  cancelWorkflow(): void {
    this.workflowStatusSubject.next(WorkflowStatus.PENDING);
  }
}