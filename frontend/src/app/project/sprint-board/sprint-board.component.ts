import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import Chart from 'chart.js/auto';

import { IUserStory, UserStoryStatus } from '../../models/user-story.model';
import { DeliveryOutput, PipelinePhase, PipelineStatus, SprintDraft } from '../../models/pipeline.model';
import { UserStoryService } from '../../services/user-story.service';
import { PipelineService } from '../../services/pipeline.service';

interface BoardColumn {
  status: UserStoryStatus;
  title: string;
}

const COLUMNS: BoardColumn[] = [
  { status: 'DRAFT', title: 'Brouillon' },
  { status: 'READY', title: 'Prêt' },
  { status: 'IN_PROGRESS', title: 'En cours' },
  { status: 'BLOCKED', title: 'Bloqué' },
  { status: 'DONE', title: 'Terminé' }
];

@Component({
  selector: 'app-sprint-board',
  standalone: false,
  templateUrl: './sprint-board.component.html',
  styleUrls: ['./sprint-board.component.css']
})
export class SprintBoardComponent implements OnInit, OnDestroy {
  activeSection = 'sprint-board';

  readonly columns = COLUMNS;

  currentProjectId = 0;
  loading = false;

  sprints: SprintDraft[] = [];
  stories: IUserStory[] = [];
  selectedSprintIndex = 0;

  private velocityChart: Chart | null = null;
  private statusChart: Chart | null = null;

  constructor(
    private route: ActivatedRoute,
    private userStoryService: UserStoryService,
    private pipelineService: PipelineService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.loading = true;

    this.pipelineService.listForProject(this.currentProjectId).subscribe({
      next: (runs) => {
        const deliveryRun = runs.find(r =>
          r.phase === PipelinePhase.DELIVERY &&
          (r.status === PipelineStatus.COMPLETED || r.status === PipelineStatus.VALIDATED)
        );
        this.sprints = (deliveryRun?.output as DeliveryOutput)?.sprints ?? [];

        this.userStoryService.getStories(this.currentProjectId).subscribe({
          next: (stories) => {
            this.stories = stories;
            this.loading = false;
            setTimeout(() => this.renderCharts(), 0);
          },
          error: () => this.loading = false
        });
      },
      error: () => this.loading = false
    });
  }

  ngOnDestroy(): void {
    this.velocityChart?.destroy();
    this.statusChart?.destroy();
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

  get selectedSprint(): SprintDraft | null {
    return this.sprints[this.selectedSprintIndex] ?? null;
  }

  selectSprint(index: number): void {
    this.selectedSprintIndex = index;
    setTimeout(() => this.renderStatusChart(), 0);
  }

  private storyByTitle(title: string): IUserStory | null {
    return this.stories.find(s => s.title === title) ?? null;
  }

  sprintStories(sprint: SprintDraft): IUserStory[] {
    return sprint.stories
      .map(s => this.storyByTitle(s.story_title))
      .filter((s): s is IUserStory => !!s);
  }

  storiesFor(status: UserStoryStatus): IUserStory[] {
    if (!this.selectedSprint) return [];
    return this.sprintStories(this.selectedSprint).filter(s => s.status === status);
  }

  get plannedPoints(): number {
    if (!this.selectedSprint) return 0;
    return this.selectedSprint.stories.reduce((sum, s) => sum + s.story_points, 0);
  }

  get completedPoints(): number {
    if (!this.selectedSprint) return 0;
    return this.sprintStories(this.selectedSprint)
      .filter(s => s.status === 'DONE')
      .reduce((sum, s) => sum + s.story_points, 0);
  }

  get progressPercent(): number {
    if (this.plannedPoints === 0) return 0;
    return Math.round((this.completedPoints / this.plannedPoints) * 100);
  }

  priorityClass(priority: string): string {
    if (priority === 'CRITICAL' || priority === 'HIGH') return 'failed';
    if (priority === 'MEDIUM') return 'progress';
    return 'todo';
  }

  private renderCharts(): void {
    this.renderVelocityChart();
    this.renderStatusChart();
  }

  private renderVelocityChart(): void {
    const el = document.getElementById('sprintVelocityChart') as HTMLCanvasElement;
    if (!el) return;

    this.velocityChart?.destroy();

    const labels = this.sprints.map(s => s.name);
    const planned = this.sprints.map(s => s.stories.reduce((sum, st) => sum + st.story_points, 0));
    const completed = this.sprints.map(sprint =>
      this.sprintStories(sprint).filter(s => s.status === 'DONE').reduce((sum, s) => sum + s.story_points, 0)
    );

    this.velocityChart = new Chart(el, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Prévu (pts)', data: planned, backgroundColor: 'rgba(139, 92, 246, .5)' },
          { label: 'Réalisé (pts)', data: completed, backgroundColor: 'rgba(52, 211, 153, .7)' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  private renderStatusChart(): void {
    const el = document.getElementById('sprintStatusChart') as HTMLCanvasElement;
    if (!el || !this.selectedSprint) return;

    this.statusChart?.destroy();

    const counts = this.columns.map(col => this.storiesFor(col.status).length);

    this.statusChart = new Chart(el, {
      type: 'doughnut',
      data: {
        labels: this.columns.map(c => c.title),
        datasets: [{
          data: counts,
          backgroundColor: ['#94a3b8', '#60a5fa', '#fbbf24', '#f87171', '#34d399']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
}
