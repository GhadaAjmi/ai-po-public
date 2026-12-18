import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { Project } from '../../models/project.model';
import { IUserStory } from '../../models/user-story.model';
import {
  BacklogOutput,
  DeliveryOutput,
  PipelinePhase,
  PipelineRun,
  PipelineStatus,
  RoadmapMilestoneDraft,
  SprintDraft
} from '../../models/pipeline.model';

import { ProjectService } from '../../services/project.service';
import { UserStoryService } from '../../services/user-story.service';
import { PipelineService } from '../../services/pipeline.service';

// Duree de secours pour les runs generes avant l'ajout de
// duration_days au Sprint Planning Agent -- les dates elles-memes
// restent toujours calculees en code (jamais une date calendaire
// inventee par le LLM), seule la DUREE de chaque sprint vient
// desormais de l'estimation reelle de l'agent.
const FALLBACK_SPRINT_DURATION_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

interface GanttBar {
  label: string;
  subtitle: string;
  startDate: Date;
  endDate: Date;
  leftPercent: number;
  widthPercent: number;
  progressPercent: number;
  kind: 'milestone' | 'sprint';
}

@Component({
  selector: 'app-delivery-gantt',
  standalone: false,
  templateUrl: './delivery-gantt.component.html',
  styleUrls: ['./delivery-gantt.component.css']
})
export class DeliveryGanttComponent implements OnInit {
  activeSection = 'delivery-gantt';

  currentProjectId = 0;
  loading = false;
  hasData = false;

  milestoneBars: GanttBar[] = [];
  sprintBars: GanttBar[] = [];

  timelineStart: Date | null = null;
  timelineEnd: Date | null = null;

  constructor(
    private route: ActivatedRoute,
    private projectService: ProjectService,
    private userStoryService: UserStoryService,
    private pipelineService: PipelineService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.load();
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

  private load(): void {
    this.loading = true;

    forkJoin({
      project: this.projectService.getProject(this.currentProjectId).pipe(catchError(() => of(null))),
      stories: this.userStoryService.getStories(this.currentProjectId).pipe(catchError(() => of([] as IUserStory[]))),
      runs: this.pipelineService.listForProject(this.currentProjectId).pipe(catchError(() => of([] as PipelineRun[])))
    }).subscribe(({ project, stories, runs }) => {
      this.build(project, stories, runs);
      this.loading = false;
    });
  }

  private build(project: Project | null, stories: IUserStory[], runs: PipelineRun[]): void {
    const latestValidated = (phase: PipelinePhase) =>
      [...runs]
        .filter(r => r.phase === phase && r.status === PipelineStatus.VALIDATED)
        .sort((a, b) => new Date(b.validated_at || 0).getTime() - new Date(a.validated_at || 0).getTime())[0];

    const backlogRun = latestValidated(PipelinePhase.BACKLOG);
    const deliveryRun = latestValidated(PipelinePhase.DELIVERY);

    const sprints: SprintDraft[] = (deliveryRun?.output as DeliveryOutput | undefined)?.sprints ?? [];
    const milestones: RoadmapMilestoneDraft[] = (backlogRun?.output as BacklogOutput | undefined)?.roadmap_milestones ?? [];

    if (sprints.length === 0) {
      this.hasData = false;
      this.sprintBars = [];
      this.milestoneBars = [];
      return;
    }

    const projectStart = project?.start_date
      ? new Date(project.start_date)
      : new Date(deliveryRun!.created_at);

    const statusByTitle = new Map(stories.map(s => [s.title.trim().toLowerCase(), s]));

    // Date de chaque sprint = date de debut du projet + la somme
    // cumulee des durees (duration_days) des sprints precedents --
    // la duree vient de l'estimation reelle du Sprint Planning Agent,
    // mais la position calendaire elle-meme reste toujours calculee en
    // code, jamais une date inventee directement par le LLM.
    const sprintDates = new Map<string, { start: Date; end: Date }>();
    const sortedSprints = [...sprints].sort((a, b) => a.order - b.order);

    let cursor = projectStart.getTime();
    for (const sprint of sortedSprints) {
      const durationDays = sprint.duration_days || FALLBACK_SPRINT_DURATION_DAYS;
      const start = new Date(cursor);
      const end = new Date(cursor + durationDays * DAY_MS);
      sprintDates.set(sprint.name, { start, end });
      cursor = end.getTime();
    }

    const timelineStart = new Date(Math.min(...[...sprintDates.values()].map(d => d.start.getTime())));
    const timelineEnd = new Date(Math.max(...[...sprintDates.values()].map(d => d.end.getTime())));
    const totalMs = timelineEnd.getTime() - timelineStart.getTime();

    const toPercent = (date: Date): number => ((date.getTime() - timelineStart.getTime()) / totalMs) * 100;

    this.sprintBars = sortedSprints.map(sprint => {
      const { start, end } = sprintDates.get(sprint.name)!;
      const totalPoints = sprint.stories.reduce((sum, s) => sum + (s.story_points || 0), 0);
      const donePoints = sprint.stories.reduce((sum, s) => {
        const real = statusByTitle.get(s.story_title.trim().toLowerCase());
        return sum + (real?.status === 'DONE' ? (s.story_points || 0) : 0);
      }, 0);

      return {
        label: sprint.name,
        subtitle: `${sprint.stories.length} stor${sprint.stories.length > 1 ? 'ies' : 'y'} · ${totalPoints} pts · ${sprint.duration_days || FALLBACK_SPRINT_DURATION_DAYS}j`,
        startDate: start,
        endDate: end,
        leftPercent: toPercent(start),
        widthPercent: toPercent(end) - toPercent(start),
        progressPercent: totalPoints ? Math.round((donePoints / totalPoints) * 100) : 0,
        kind: 'sprint'
      };
    });

    this.milestoneBars = milestones.map(milestone => {
      const matchingSprints = sortedSprints.filter(sprint =>
        sprint.stories.some(s => milestone.story_titles?.includes(s.story_title))
      );

      const ranges = matchingSprints.map(s => sprintDates.get(s.name)!);
      const start = ranges.length ? new Date(Math.min(...ranges.map(r => r.start.getTime()))) : timelineStart;
      const end = ranges.length ? new Date(Math.max(...ranges.map(r => r.end.getTime()))) : timelineStart;

      return {
        label: milestone.title,
        subtitle: milestone.description,
        startDate: start,
        endDate: end,
        leftPercent: toPercent(start),
        widthPercent: Math.max(toPercent(end) - toPercent(start), 2),
        progressPercent: 0,
        kind: 'milestone'
      };
    });

    this.timelineStart = timelineStart;
    this.timelineEnd = timelineEnd;
    this.hasData = true;
  }

  formatDate(date: Date | null): string {
    if (!date) return '';
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
