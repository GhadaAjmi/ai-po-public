import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { IUatScenario, UatScenarioStatus } from '../../models/user-story.model';
import { DeliveryOutput, PipelinePhase, PipelineRun, PipelineStatus } from '../../models/pipeline.model';
import { UatScenarioService } from '../../services/uat-scenario.service';
import { PipelineService } from '../../services/pipeline.service';
import { NotificationService } from '../../services/notification.service';
import { currentUserCanManageProjects } from '../../models/user.model';

interface UatStoryGroup {
  storyTitle: string;
  scenarios: IUatScenario[];
}

interface UatCounts {
  total: number;
  passed: number;
  failed: number;
  pending: number;
  progressPercent: number;
}

interface UatSprintGroup {
  sprintName: string;
  sprintGoal: string;
  order: number;
  storyGroups: UatStoryGroup[];
  counts: UatCounts;
}

const UNPLANNED_SPRINT_NAME = 'Hors sprint';

@Component({
  selector: 'app-delivery-uat',
  standalone: false,
  templateUrl: './delivery-uat.component.html',
  styleUrls: ['./delivery-uat.component.css']
})
export class DeliveryUatComponent implements OnInit {
  activeSection = 'delivery-uat';

  currentProjectId = 0;
  loading = false;
  updatingId: number | null = null;
  readonly canManage = currentUserCanManageProjects();

  scenarios: IUatScenario[] = [];
  sprintGroups: UatSprintGroup[] = [];

  private storyToSprint = new Map<string, { name: string; goal: string; order: number }>();

  constructor(
    private route: ActivatedRoute,
    private uatScenarioService: UatScenarioService,
    private pipelineService: PipelineService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.loadScenarios();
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

  loadScenarios(): void {
    this.loading = true;

    forkJoin({
      scenarios: this.uatScenarioService.getScenarios(this.currentProjectId).pipe(catchError(() => of([] as IUatScenario[]))),
      runs: this.pipelineService.listForProject(this.currentProjectId).pipe(catchError(() => of([] as PipelineRun[])))
    }).subscribe({
      next: ({ scenarios, runs }) => {
        this.scenarios = scenarios;
        this.buildSprintMapping(runs);
        this.sprintGroups = this.buildSprintGroups();
        this.loading = false;
      },
      error: () => {
        this.scenarios = [];
        this.sprintGroups = [];
        this.loading = false;
      }
    });
  }

  private buildSprintMapping(runs: PipelineRun[]): void {
    this.storyToSprint.clear();

    const deliveryRun = [...runs]
      .filter(r => r.phase === PipelinePhase.DELIVERY && r.status === PipelineStatus.VALIDATED)
      .sort((a, b) => new Date(b.validated_at || 0).getTime() - new Date(a.validated_at || 0).getTime())[0];

    const sprints = (deliveryRun?.output as DeliveryOutput | undefined)?.sprints ?? [];

    for (const sprint of sprints) {
      for (const story of sprint.stories) {
        this.storyToSprint.set(story.story_title.trim().toLowerCase(), {
          name: sprint.name,
          goal: sprint.goal,
          order: sprint.order
        });
      }
    }
  }

  private buildSprintGroups(): UatSprintGroup[] {
    const bySprint = new Map<string, UatSprintGroup>();

    for (const s of this.scenarios) {
      const sprint = this.storyToSprint.get(s.story_title.trim().toLowerCase());
      const sprintName = sprint?.name ?? UNPLANNED_SPRINT_NAME;

      let group = bySprint.get(sprintName);
      if (!group) {
        group = {
          sprintName,
          sprintGoal: sprint?.goal ?? '',
          order: sprint?.order ?? Number.MAX_SAFE_INTEGER,
          storyGroups: [],
          counts: { total: 0, passed: 0, failed: 0, pending: 0, progressPercent: 0 }
        };
        bySprint.set(sprintName, group);
      }

      let storyGroup = group.storyGroups.find(g => g.storyTitle === s.story_title);
      if (!storyGroup) {
        storyGroup = { storyTitle: s.story_title, scenarios: [] };
        group.storyGroups.push(storyGroup);
      }
      storyGroup.scenarios.push(s);
    }

    const groups = Array.from(bySprint.values()).sort((a, b) => a.order - b.order);
    for (const group of groups) {
      group.counts = this.countsOf(group.storyGroups.flatMap(g => g.scenarios));
    }
    return groups;
  }

  private countsOf(scenarios: IUatScenario[]): UatCounts {
    const total = scenarios.length;
    const passed = scenarios.filter(s => s.status === 'PASSED').length;
    const failed = scenarios.filter(s => s.status === 'FAILED').length;
    const pending = scenarios.filter(s => s.status === 'PENDING').length;
    const progressPercent = total ? Math.round(((passed + failed) / total) * 100) : 0;
    return { total, passed, failed, pending, progressPercent };
  }

  get totalCount(): number {
    return this.scenarios.length;
  }

  get passedCount(): number {
    return this.scenarios.filter(s => s.status === 'PASSED').length;
  }

  get failedCount(): number {
    return this.scenarios.filter(s => s.status === 'FAILED').length;
  }

  get pendingCount(): number {
    return this.scenarios.filter(s => s.status === 'PENDING').length;
  }

  get progressPercent(): number {
    if (this.totalCount === 0) return 0;
    return Math.round(((this.passedCount + this.failedCount) / this.totalCount) * 100);
  }

  statusClass(status: UatScenarioStatus): string {
    if (status === 'PASSED') return 'done';
    if (status === 'FAILED') return 'failed';
    return 'todo';
  }

  markResult(scenario: IUatScenario, status: UatScenarioStatus): void {
    if (!this.canManage || scenario.status === status || this.updatingId) return;

    this.updatingId = scenario.id;
    const previousStatus = scenario.status;
    scenario.status = status;

    this.uatScenarioService.markResult(scenario.id, status).subscribe({
      next: (updated) => {
        scenario.status = updated.status;
        scenario.tested_by_name = updated.tested_by_name;
        scenario.tested_at = updated.tested_at;
        this.updatingId = null;
        this.sprintGroups = this.buildSprintGroups();
      },
      error: () => {
        scenario.status = previousStatus;
        this.updatingId = null;
        this.notificationService.error('Échec de la mise à jour du résultat.');
      }
    });
  }
}
