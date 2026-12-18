import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import Chart from 'chart.js/auto';

import { IUserStory } from '../../models/user-story.model';
import { DeliveryOutput, PipelinePhase, PipelineStatus, SprintDraft } from '../../models/pipeline.model';
import { UserStoryService } from '../../services/user-story.service';
import { PipelineService } from '../../services/pipeline.service';

interface EpicBreakdown {
  epicTitle: string;
  points: number;
  storyCount: number;
}

interface SprintBreakdown {
  sprint: SprintDraft;
  epics: EpicBreakdown[];
  totalPoints: number;
}

const EPIC_COLORS = [
  '#7c77ff', '#a855f7', '#22d3ee', '#34d399', '#f59e0b', '#ec4899', '#60a5fa', '#f87171'
];

@Component({
  selector: 'app-sprint-distribution',
  standalone: false,
  templateUrl: './sprint-distribution.component.html',
  styleUrls: ['./sprint-distribution.component.css']
})
export class SprintDistributionComponent implements OnInit, OnDestroy {
  activeSection = 'sprint-distribution';

  currentProjectId = 0;
  loading = false;

  sprints: SprintDraft[] = [];
  stories: IUserStory[] = [];
  breakdown: SprintBreakdown[] = [];
  epicColors = new Map<string, string>();

  private chart: Chart | null = null;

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
            this.buildBreakdown();
            this.loading = false;
            setTimeout(() => this.renderChart(), 0);
          },
          error: () => this.loading = false
        });
      },
      error: () => this.loading = false
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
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

  private buildBreakdown(): void {
    const storyByTitle = new Map(this.stories.map(s => [s.title, s]));
    const allEpicTitles = new Set<string>();

    this.breakdown = this.sprints.map(sprint => {
      const perEpic = new Map<string, EpicBreakdown>();

      for (const sprintStory of sprint.stories) {
        const story = storyByTitle.get(sprintStory.story_title);
        const epicTitle = story?.epic_title || 'Non classé';
        allEpicTitles.add(epicTitle);

        const existing = perEpic.get(epicTitle);
        if (existing) {
          existing.points += sprintStory.story_points;
          existing.storyCount += 1;
        } else {
          perEpic.set(epicTitle, { epicTitle, points: sprintStory.story_points, storyCount: 1 });
        }
      }

      const epics = Array.from(perEpic.values()).sort((a, b) => b.points - a.points);
      return { sprint, epics, totalPoints: epics.reduce((sum, e) => sum + e.points, 0) };
    });

    Array.from(allEpicTitles).forEach((title, i) => {
      this.epicColors.set(title, EPIC_COLORS[i % EPIC_COLORS.length]);
    });
  }

  colorFor(epicTitle: string): string {
    return this.epicColors.get(epicTitle) || '#94a3b8';
  }

  private renderChart(): void {
    const el = document.getElementById('sprintDistributionChart') as HTMLCanvasElement;
    if (!el) return;

    this.chart?.destroy();

    const labels = this.sprints.map(s => s.name);
    const epicTitles = Array.from(this.epicColors.keys());

    const datasets = epicTitles.map(epicTitle => ({
      label: epicTitle,
      data: this.breakdown.map(b => b.epics.find(e => e.epicTitle === epicTitle)?.points ?? 0),
      backgroundColor: this.colorFor(epicTitle)
    }));

    this.chart = new Chart(el, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true },
          y: { stacked: true, beginAtZero: true, title: { display: true, text: 'Points' } }
        }
      }
    });
  }
}
