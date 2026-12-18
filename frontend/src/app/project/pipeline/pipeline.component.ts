import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { Project } from '../../models/project.model';
import {
  BacklogOutput,
  DeliveryOutput,
  DiscoveryOutput,
  MonitoringOutput,
  PipelinePhase,
  PipelineRun,
  PipelineStatus,
  RequirementsOutput
} from '../../models/pipeline.model';
import { ProjectService } from '../../services/project.service';
import { PipelineService } from '../../services/pipeline.service';
import { NotificationService } from '../../services/notification.service';

interface StepDefinition {
  phase: PipelinePhase;
  title: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-pipeline',
  standalone: false,
  templateUrl: './pipeline.component.html',
  styleUrls: ['./pipeline.component.css']
})
export class PipelineComponent implements OnInit {
  activeSection = 'pipeline';

  readonly PipelinePhase = PipelinePhase;
  readonly PipelineStatus = PipelineStatus;

  readonly steps: StepDefinition[] = [
    {
      phase: PipelinePhase.DISCOVERY,
      title: 'Discovery',
      description: "Analyse la vision, l'objectif métier et le contexte du projet pour en extraire des opportunités produit.",
      icon: 'fa-solid fa-magnifying-glass-chart'
    },
    {
      phase: PipelinePhase.REQUIREMENTS,
      title: 'Requirements',
      description: 'Vision produit, exigences métier, user stories, critères d\'acceptation, NFR et risques.',
      icon: 'fa-solid fa-clipboard-list'
    },
    {
      phase: PipelinePhase.BACKLOG,
      title: 'Backlog',
      description: 'Priorise les User Stories (valeur métier, priorité), détecte les dépendances et propose une roadmap.',
      icon: 'fa-solid fa-list-check'
    },
    {
      phase: PipelinePhase.DELIVERY,
      title: 'Delivery',
      description: 'Sprints, assignation aux équipes, scénarios UAT et statut de release.',
      icon: 'fa-solid fa-rocket'
    },
    {
      phase: PipelinePhase.MONITORING,
      title: 'Monitoring',
      description: 'KPIs réels, estimation d\'adoption et risques post-livraison.',
      icon: 'fa-solid fa-gauge-high'
    }
  ];

  project: Project | null = null;
  currentProjectId = 0;

  runsByPhase: Partial<Record<PipelinePhase, PipelineRun>> = {};
  launchingPhase: PipelinePhase | null = null;
  validatingRunId: number | null = null;
  runningAll = false;

  constructor(
    private route: ActivatedRoute,
    private projectService: ProjectService,
    private pipelineService: PipelineService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();

    if (!this.currentProjectId) return;

    this.projectService.getProject(this.currentProjectId).subscribe({
      next: (project) => this.project = project
    });

    this.pipelineService.listForProject(this.currentProjectId).subscribe({
      next: (runs) => this.restoreLatestRuns(runs)
    });
  }

  private resolveProjectId(): number {
    let currentRoute: ActivatedRoute | null = this.route;
    while (currentRoute) {
      const id = currentRoute.snapshot.paramMap.get('id');
      if (id) return Number(id);
      currentRoute = currentRoute.parent;
    }
    return 0;
  }

  private restoreLatestRuns(runs: PipelineRun[]): void {
    // Les runs arrivent triees -created_at (voir PipelineRun.Meta cote backend) :
    // la premiere rencontree par phase est donc la plus recente.
    for (const run of runs) {
      if (!this.runsByPhase[run.phase]) {
        this.runsByPhase[run.phase] = run;
      }
    }
  }

  getRun(phase: PipelinePhase): PipelineRun | null {
    return this.runsByPhase[phase] ?? null;
  }

  isUnlocked(index: number): boolean {
    if (index === 0) return true;
    const previousPhase = this.steps[index - 1].phase;
    return this.getRun(previousPhase)?.status === PipelineStatus.VALIDATED;
  }

  isBusy(): boolean {
    return this.launchingPhase !== null || this.validatingRunId !== null || this.runningAll;
  }

  async runFullPipeline(): Promise<void> {
    if (this.isBusy() || !this.currentProjectId) return;

    this.runningAll = true;

    for (const step of this.steps) {
      this.launchingPhase = step.phase;

      let run: PipelineRun;
      try {
        run = await firstValueFrom(this.pipelineService.launch(this.currentProjectId, step.phase));
        this.runsByPhase[step.phase] = run;
      } catch (err: any) {
        this.launchingPhase = null;
        this.runningAll = false;
        this.notificationService.error(err?.error?.detail || `Échec du pipeline complet à la phase ${step.phase}.`);
        return;
      }
      this.launchingPhase = null;

      if (run.status !== PipelineStatus.COMPLETED) {
        this.runningAll = false;
        return;
      }

      this.validatingRunId = run.id;
      try {
        const validated = await firstValueFrom(this.pipelineService.validate(run.id));
        this.runsByPhase[step.phase] = validated;
      } catch {
        this.validatingRunId = null;
        this.runningAll = false;
        this.notificationService.error(`Échec de la validation automatique de la phase ${step.phase}.`);
        return;
      }
      this.validatingRunId = null;
    }

    this.runningAll = false;
    this.notificationService.success('Le pipeline complet a été généré et validé avec succès.', 'Pipeline terminé');
  }

  launch(phase: PipelinePhase): void {
    if (this.isBusy() || !this.currentProjectId) return;

    this.launchingPhase = phase;
    this.pipelineService.launch(this.currentProjectId, phase).subscribe({
      next: (run) => {
        this.runsByPhase[phase] = run;
        this.launchingPhase = null;
        this.notificationService.success(`La phase ${phase} a été générée avec succès.`, 'Phase terminée');
      },
      error: (err) => {
        this.launchingPhase = null;
        this.notificationService.error(err?.error?.detail || `Échec du lancement de la phase ${phase}.`);
      }
    });
  }

  validate(run: PipelineRun): void {
    if (this.isBusy()) return;

    this.validatingRunId = run.id;
    this.pipelineService.validate(run.id).subscribe({
      next: (updated) => {
        this.runsByPhase[updated.phase] = updated;
        this.validatingRunId = null;
        this.notificationService.success(`La phase ${updated.phase} a été validée.`, 'Phase validée');
      },
      error: () => {
        this.validatingRunId = null;
        this.notificationService.error('Échec de la validation.');
      }
    });
  }

  statusLabel(status: PipelineStatus | undefined): string {
    switch (status) {
      case PipelineStatus.RUNNING: return 'En cours';
      case PipelineStatus.COMPLETED: return 'Terminé — à valider';
      case PipelineStatus.FAILED: return 'Échec';
      case PipelineStatus.VALIDATED: return 'Validé';
      default: return 'En attente';
    }
  }

  statusClass(status: PipelineStatus | undefined): string {
    switch (status) {
      case PipelineStatus.COMPLETED: return 'progress';
      case PipelineStatus.FAILED: return 'failed';
      case PipelineStatus.VALIDATED: return 'done';
      default: return 'todo';
    }
  }

  discoveryOutput(run: PipelineRun | null): DiscoveryOutput | null {
    return run?.output as DiscoveryOutput ?? null;
  }

  requirementsOutput(run: PipelineRun | null): RequirementsOutput | null {
    return run?.output as RequirementsOutput ?? null;
  }

  backlogOutput(run: PipelineRun | null): BacklogOutput | null {
    return run?.output as BacklogOutput ?? null;
  }

  deliveryOutput(run: PipelineRun | null): DeliveryOutput | null {
    return run?.output as DeliveryOutput ?? null;
  }

  monitoringOutput(run: PipelineRun | null): MonitoringOutput | null {
    return run?.output as MonitoringOutput ?? null;
  }


  impactClass(impact: string): string {
    if (impact === 'high') return 'failed';
    if (impact === 'medium') return 'progress';
    return 'todo';
  }

  priorityClass(priority: string): string {
    if (priority === 'CRITICAL' || priority === 'HIGH') return 'failed';
    if (priority === 'MEDIUM') return 'progress';
    return 'todo';
  }
}
