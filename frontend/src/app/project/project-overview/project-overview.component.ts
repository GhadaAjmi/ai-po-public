import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { Project } from '../../models/project.model';
import { IEpic } from '../../models/epic.model';
import { IUserStory } from '../../models/user-story.model';
import { IMeeting } from '../../models/meeting.model';
import { PipelinePhase, PipelineRun, PipelineStatus, DeliveryOutput } from '../../models/pipeline.model';

import { ProjectService } from '../../services/project.service';
import { EpicService } from '../../services/epic.service';
import { UserStoryService } from '../../services/user-story.service';
import { DocumentService } from '../../services/document.service';
import { MeetingService } from '../../services/meeting.service';
import { PipelineService } from '../../services/pipeline.service';
import { ChatService } from '../../services/chat.service';
import { MemoryStats } from '../../models/memory.model';

interface ProjectOverview {
  name: string;
  description: string;
  progress: number;
  epics: number;
  userStories: number;
  storiesDone: number;
  newStoriesThisMonth: number;
}

interface ProjectMetric {
  label: string;
  value: string | number;
  delta: string;
  icon: string;
  iconBg: string;
  color: string;
}

interface LiveItem {
  text: string;
  time: string;
  color: string;
}

interface ProjectAgent {
  id: string;
  name: string;
  role: string;
  description: string;
  icon: string;
  iconBg: string;
  iconBorder: string;
  iconColor: string;
  statusColor: string;
  statusClass: string;
  statusLabel: string;
  active: boolean;
  route: string;
}

type AnalyticsRange = '7d' | '30d' | '90d' | 'All';

interface AnalyticsKpi {
  label: string;
  value: string;
  delta: string;
  icon: string;
  iconBg: string;
  color: string;
}

interface VelocityItem {
  sprint: string;
  planned: number;
  actual: number;
}

interface WeeklyOutput {
  week: string;
  done: number;
  inProgress: number;
  other: number;
}

interface AgentUsage {
  name: string;
  calls: number;
  percent: number;
  color: string;
}

interface StatusBreakdown {
  label: string;
  count: number;
  percent: number;
  color: string;
}

const PHASE_LABELS: Record<PipelinePhase, string> = {
  [PipelinePhase.DISCOVERY]: 'Discovery',
  [PipelinePhase.REQUIREMENTS]: 'Requirements',
  [PipelinePhase.BACKLOG]: 'Backlog',
  [PipelinePhase.DELIVERY]: 'Delivery',
  [PipelinePhase.MONITORING]: 'Monitoring'
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Brouillon',
  READY: 'Prêt',
  IN_PROGRESS: 'En cours',
  BLOCKED: 'Bloqué',
  DONE: 'Terminé'
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: '#94a3b8',
  READY: '#60a5fa',
  IN_PROGRESS: '#fbbf24',
  BLOCKED: '#f87171',
  DONE: '#34d399'
};

@Component({
  selector: 'app-project-overview',
  templateUrl: './project-overview.component.html',
  styleUrl: './project-overview.component.css',
  standalone: false
})
export class ProjectOverviewComponent implements OnInit {

  projectId = 0;
  loading = false;

  overview: ProjectOverview | null = null;

  selectedRange: AnalyticsRange = '30d';
  ranges: AnalyticsRange[] = ['7d', '30d', '90d', 'All'];

  analyticsKpis: AnalyticsKpi[] = [];
  velocityData: VelocityItem[] = [];
  weeklyOutput: WeeklyOutput[] = [];
  agentUsage: AgentUsage[] = [];
  statusBreakdown: StatusBreakdown[] = [];
  agents: ProjectAgent[] = [];
  projectMetrics: ProjectMetric[] = [];
  liveItems: LiveItem[] = [];

  // Données brutes conservées pour recalculer les KPIs quand la plage change
  private allRuns: PipelineRun[] = [];
  private allMeetings: IMeeting[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private epicService: EpicService,
    private userStoryService: UserStoryService,
    private documentService: DocumentService,
    private meetingService: MeetingService,
    private pipelineService: PipelineService,
    private chatService: ChatService
  ) {}

  ngOnInit(): void {
    this.projectId = this.resolveProjectId();
    if (this.projectId) {
      this.loadAll();
    }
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

  get maxVelocity(): number {
    if (!this.velocityData.length) return 1;
    return Math.max(1, ...this.velocityData.map(item => Math.max(item.planned, item.actual)));
  }

  get maxWeeklyOutput(): number {
    if (!this.weeklyOutput.length) return 1;
    return Math.max(1, ...this.weeklyOutput.map(item => item.done + item.inProgress + item.other));
  }

  getVelocityHeight(value: number): number {
    return Math.round((value / this.maxVelocity) * 100);
  }

  getWeeklyHeight(value: number): number {
    return Math.round((value / this.maxWeeklyOutput) * 100);
  }

  get activeAgentsCount(): number {
    return this.agents.filter(agent => agent.active).length;
  }

  setRange(range: AnalyticsRange): void {
    this.selectedRange = range;
    this.recomputeRangeKpis();
  }

  openProjectChat(): void {
    this.router.navigate(['/project', this.projectId, 'chat']);
  }

  // ==============================================================
  // CHARGEMENT DES DONNÉES RÉELLES
  // ==============================================================

  private loadAll(): void {
    this.loading = true;

    this.projectService.getProject(this.projectId).subscribe({
      next: (project) => this.loadAnalytics(project),
      error: () => this.loading = false
    });
  }

  private loadAnalytics(project: Project): void {
    forkJoin({
      epics: this.epicService.getEpics(this.projectId).pipe(catchError(() => of([] as IEpic[]))),
      stories: this.userStoryService.getStories(this.projectId).pipe(catchError(() => of([] as IUserStory[]))),
      docs: this.documentService.getDocuments(this.projectId).pipe(
        map(res => res.results ?? []),
        catchError(() => of([]))
      ),
      meetings: this.meetingService.getMeetings(String(this.projectId)).pipe(
        map(res => res.results ?? []),
        catchError(() => of([] as IMeeting[]))
      ),
      runs: this.pipelineService.listForProject(this.projectId).pipe(catchError(() => of([] as PipelineRun[]))),
      memoryStats: this.chatService.getMemoryStats(this.projectId).pipe(catchError(() => of(null as MemoryStats | null)))
    }).subscribe(({ epics, stories, docs, meetings, runs, memoryStats }) => {
      this.buildOverview(project, epics, stories, docs.length, meetings, runs, memoryStats);
      this.loading = false;
    });
  }

  private buildOverview(
    project: Project,
    epics: IEpic[],
    stories: IUserStory[],
    documentsCount: number,
    meetings: IMeeting[],
    runs: PipelineRun[],
    memoryStats: MemoryStats | null
  ): void {
    this.allRuns = runs;
    this.allMeetings = meetings;

    const cutoff30 = this.daysAgo(30);
    const doneStories = stories.filter(s => s.status === 'DONE');
    const completionRate = stories.length ? Math.round((doneStories.length / stories.length) * 100) : 0;

    this.overview = {
      name: project.name,
      description: project.description,
      progress: completionRate,
      epics: epics.length,
      userStories: stories.length,
      storiesDone: doneStories.length,
      newStoriesThisMonth: stories.filter(s => new Date(s.created_at) >= cutoff30).length
    };

    const sortedRuns = [...runs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const validatedPhases = new Set(runs.filter(r => r.status === PipelineStatus.VALIDATED).map(r => r.phase));
    const completedMeetings = meetings.filter(m => m.status === 'COMPLETED');

    const latestDelivery = sortedRuns.find(
      r => r.phase === PipelinePhase.DELIVERY && r.status === PipelineStatus.VALIDATED
    );
    const deliveryOutput = latestDelivery?.output as DeliveryOutput | undefined;
    const sprints = deliveryOutput?.sprints ?? [];

    // Statut réel des User Stories, indexé par titre, pour croiser avec les sprints planifiés
    const statusByTitle = new Map(stories.map(s => [s.title.trim().toLowerCase(), s.status]));

    this.velocityData = sprints.map(sprint => {
      const planned = sprint.stories.reduce((sum, s) => sum + (s.story_points || 0), 0);
      const actual = sprint.stories.reduce((sum, s) => {
        const status = statusByTitle.get(s.story_title.trim().toLowerCase());
        return sum + (status === 'DONE' ? (s.story_points || 0) : 0);
      }, 0);
      return { sprint: sprint.name, planned, actual };
    });

    this.weeklyOutput = this.buildWeeklyOutput(stories);
    this.statusBreakdown = this.buildStatusBreakdown(stories);
    this.agentUsage = this.buildAgentUsage(runs);
    this.agents = this.buildAgents(sortedRuns, meetings, project.organization);

    this.projectMetrics = [
      {
        label: 'Documents indexés',
        value: documentsCount,
        delta: '',
        icon: 'fa-solid fa-database',
        iconBg: 'rgba(139,92,246,.14)',
        color: '#a78bfa'
      },
      {
        label: 'Réunions analysées',
        value: completedMeetings.length,
        delta: '',
        icon: 'fa-solid fa-microphone-lines',
        iconBg: 'rgba(52,211,153,.12)',
        color: '#34d399'
      },
      {
        label: 'Sprints planifiés',
        value: sprints.length,
        delta: '',
        icon: 'fa-solid fa-calendar-check',
        iconBg: 'rgba(59,130,246,.12)',
        color: '#60a5fa'
      },
      {
        label: 'Phases IA validées',
        value: `${validatedPhases.size}/5`,
        delta: '',
        icon: 'fa-solid fa-robot',
        iconBg: 'rgba(245,158,11,.1)',
        color: '#fbbf24'
      },
      {
        label: 'Mémoire indexée',
        value: memoryStats?.total ?? 0,
        delta: '',
        icon: 'fa-solid fa-brain',
        iconBg: 'rgba(124,119,255,.12)',
        color: '#7c77ff'
      }
    ];

    this.liveItems = this.buildLiveFeed(sortedRuns, meetings);

    this.recomputeRangeKpis();
  }

  private recomputeRangeKpis(): void {
    const cutoff = this.rangeCutoff(this.selectedRange);
    const runsInRange = cutoff ? this.allRuns.filter(r => new Date(r.created_at) >= cutoff) : this.allRuns;
    const meetingsInRange = cutoff ? this.allMeetings.filter(m => new Date(m.created_at) >= cutoff) : this.allMeetings;
    const completedMeetingsInRange = meetingsInRange.filter(m => m.status === 'COMPLETED');
    const meetingSeconds = completedMeetingsInRange.reduce((sum, m) => sum + (m.duration_seconds || 0), 0);

    const sortedRuns = [...this.allRuns].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const latestDelivery = sortedRuns.find(
      r => r.phase === PipelinePhase.DELIVERY && r.status === PipelineStatus.VALIDATED
    );
    const sprintsCount = ((latestDelivery?.output as DeliveryOutput | undefined)?.sprints ?? []).length;

    this.analyticsKpis = [
      {
        label: 'Runs IA lancées',
        value: String(runsInRange.length),
        delta: this.selectedRange,
        icon: 'fa-solid fa-wand-magic-sparkles',
        iconBg: 'rgba(139,92,246,.14)',
        color: '#a78bfa'
      },
      {
        label: 'User Stories',
        value: String(this.overview?.userStories ?? 0),
        delta: 'total',
        icon: 'fa-solid fa-book-open',
        iconBg: 'rgba(168,85,247,.14)',
        color: '#c084fc'
      },
      {
        label: 'Sprints planifiés',
        value: String(sprintsCount),
        delta: 'Delivery validé',
        icon: 'fa-solid fa-calendar-check',
        iconBg: 'rgba(34,211,238,.12)',
        color: '#22d3ee'
      },
      {
        label: 'Heures de réunion',
        value: `${(meetingSeconds / 3600).toFixed(1)}h`,
        delta: this.selectedRange,
        icon: 'fa-solid fa-microphone-lines',
        iconBg: 'rgba(52,211,153,.12)',
        color: '#34d399'
      }
    ];
  }

  private buildWeeklyOutput(stories: IUserStory[]): WeeklyOutput[] {
    if (!stories.length) return [];

    const weeks: WeeklyOutput[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - i * 7 - 6);
      const weekEnd = new Date(now);
      weekEnd.setDate(now.getDate() - i * 7);

      const inWeek = stories.filter(s => {
        const created = new Date(s.created_at);
        return created >= weekStart && created <= weekEnd;
      });

      weeks.push({
        week: `S-${i}`,
        done: inWeek.filter(s => s.status === 'DONE').length,
        inProgress: inWeek.filter(s => s.status === 'IN_PROGRESS').length,
        other: inWeek.filter(s => s.status !== 'DONE' && s.status !== 'IN_PROGRESS').length
      });
    }

    return weeks;
  }

  private buildStatusBreakdown(stories: IUserStory[]): StatusBreakdown[] {
    if (!stories.length) return [];

    const order: (keyof typeof STATUS_LABELS)[] = ['DRAFT', 'READY', 'IN_PROGRESS', 'BLOCKED', 'DONE'];
    return order.map(status => {
      const count = stories.filter(s => s.status === status).length;
      return {
        label: STATUS_LABELS[status],
        count,
        percent: Math.round((count / stories.length) * 100),
        color: STATUS_COLORS[status]
      };
    }).filter(item => item.count > 0);
  }

  private buildAgentUsage(runs: PipelineRun[]): AgentUsage[] {
    if (!runs.length) return [];

    const colors: Record<PipelinePhase, string> = {
      [PipelinePhase.DISCOVERY]: '#34d399',
      [PipelinePhase.REQUIREMENTS]: '#60a5fa',
      [PipelinePhase.BACKLOG]: '#a855f7',
      [PipelinePhase.DELIVERY]: '#f59e0b',
      [PipelinePhase.MONITORING]: '#22d3ee'
    };

    return (Object.keys(PHASE_LABELS) as PipelinePhase[])
      .map(phase => {
        const calls = runs.filter(r => r.phase === phase).length;
        return {
          name: PHASE_LABELS[phase],
          calls,
          percent: Math.round((calls / runs.length) * 100),
          color: colors[phase]
        };
      })
      .filter(item => item.calls > 0);
  }

  private buildAgents(sortedRuns: PipelineRun[], meetings: IMeeting[], organization: number): ProjectAgent[] {
    const latestFor = (phase: PipelinePhase) => sortedRuns.find(r => r.phase === phase) ?? null;

    const statusLabel = (run: PipelineRun | null): string => {
      if (!run) return 'Non lancé';
      switch (run.status) {
        case PipelineStatus.RUNNING: return 'En cours';
        case PipelineStatus.COMPLETED: return 'À valider';
        case PipelineStatus.FAILED: return 'Échec';
        case PipelineStatus.VALIDATED: return 'Validé';
        default: return 'En attente';
      }
    };

    const statusColor = (run: PipelineRun | null): { color: string; cls: string } => {
      if (!run) return { color: '#94a3b8', cls: '' };
      switch (run.status) {
        case PipelineStatus.VALIDATED: return { color: '#34d399', cls: 'son' };
        case PipelineStatus.COMPLETED: return { color: '#60a5fa', cls: 'sinfo' };
        case PipelineStatus.RUNNING: return { color: '#fbbf24', cls: 'swarn' };
        case PipelineStatus.FAILED: return { color: '#f87171', cls: 'sdanger' };
        default: return { color: '#94a3b8', cls: '' };
      }
    };

    const phaseAgent = (
      id: string, name: string, role: string, description: string,
      icon: string, iconBg: string, iconBorder: string, iconColor: string,
      phase: PipelinePhase, route: string
    ): ProjectAgent => {
      const run = latestFor(phase);
      const st = statusColor(run);
      return {
        id, name, role, description, icon, iconBg, iconBorder, iconColor,
        statusColor: st.color, statusClass: st.cls, statusLabel: statusLabel(run),
        active: !!run, route
      };
    };

    const anyRun = sortedRuns.length > 0;
    const completedMeetings = meetings.filter(m => m.status === 'COMPLETED');

    return [
      {
        id: 'orchestrator',
        name: 'Agent Orchestrateur',
        role: 'Coordination multi-agents',
        description: 'Distribue les demandes entre les agents et consolide les réponses utiles au Product Owner.',
        icon: 'fa-solid fa-diagram-project',
        iconBg: 'rgba(139,92,246,.14)', iconBorder: 'rgba(139,92,246,.28)', iconColor: '#a78bfa',
        statusColor: anyRun ? '#34d399' : '#94a3b8', statusClass: anyRun ? 'son' : '',
        statusLabel: anyRun ? `${sortedRuns.length} run(s)` : 'Non lancé',
        active: anyRun, route: 'pipeline'
      },
      phaseAgent(
        'discovery', 'Agent Discovery', 'Analyse des besoins',
        'Clarifie le contexte, les objectifs métier, les utilisateurs et les contraintes du projet.',
        'fa-solid fa-magnifying-glass-chart', 'rgba(52,211,153,.12)', 'rgba(52,211,153,.25)', '#34d399',
        PipelinePhase.DISCOVERY, 'discovery-lab'
      ),
      phaseAgent(
        'requirements', 'Agent Vision & Requirements', 'Stratégie produit',
        'Formalise la vision, les objectifs, les exigences métier et les user stories.',
        'fa-solid fa-bullseye', 'rgba(59,130,246,.12)', 'rgba(59,130,246,.25)', '#60a5fa',
        PipelinePhase.REQUIREMENTS, 'requirements-lab'
      ),
      phaseAgent(
        'backlog', 'Agent Backlog', 'Priorisation',
        'Transforme les besoins en backlog priorisé avec dépendances et roadmap.',
        'fa-solid fa-list-check', 'rgba(245,158,11,.12)', 'rgba(245,158,11,.24)', '#fbbf24',
        PipelinePhase.BACKLOG, 'backlog-lab'
      ),
      phaseAgent(
        'delivery', 'Agent Delivery', 'Planification agile',
        'Prépare les sprints, assigne les tâches et évalue la préparation à la release.',
        'fa-solid fa-calendar-days', 'rgba(236,72,153,.12)', 'rgba(236,72,153,.24)', '#f472b6',
        PipelinePhase.DELIVERY, 'delivery-lab'
      ),
      phaseAgent(
        'monitoring', 'Agent Monitoring', 'Suivi post-livraison',
        'Calcule les KPIs réels, estime l’adoption et surveille les risques post-livraison.',
        'fa-solid fa-gauge-high', 'rgba(168,85,247,.12)', 'rgba(168,85,247,.24)', '#c084fc',
        PipelinePhase.MONITORING, 'monitoring-lab'
      ),
      {
        id: 'voice',
        name: 'Agent Voice',
        role: 'Assistant vocal',
        description: 'Transcrit les réunions et extrait les décisions, risques et actions.',
        icon: 'fa-solid fa-microphone',
        iconBg: 'rgba(34,211,238,.12)', iconBorder: 'rgba(34,211,238,.24)', iconColor: '#22d3ee',
        statusColor: completedMeetings.length ? '#34d399' : '#94a3b8',
        statusClass: completedMeetings.length ? 'son' : '',
        statusLabel: completedMeetings.length ? `${completedMeetings.length} réunion(s)` : 'Non lancé',
        active: completedMeetings.length > 0, route: 'reunions'
      }
    ];
  }

  private buildLiveFeed(sortedRuns: PipelineRun[], meetings: IMeeting[]): LiveItem[] {
    type Event = { text: string; timestamp: Date; color: string };
    const events: Event[] = [];

    for (const run of sortedRuns.slice(0, 10)) {
      const label = PHASE_LABELS[run.phase];
      let text = `Phase ${label} lancée`;
      let color = '#a78bfa';
      if (run.status === PipelineStatus.VALIDATED) { text = `Phase ${label} validée`; color = '#34d399'; }
      else if (run.status === PipelineStatus.COMPLETED) { text = `Phase ${label} terminée — en attente de validation`; color = '#60a5fa'; }
      else if (run.status === PipelineStatus.FAILED) { text = `Phase ${label} en échec`; color = '#f87171'; }
      events.push({ text, timestamp: new Date(run.updated_at), color });
    }

    for (const meeting of meetings.filter(m => m.status === 'COMPLETED').slice(0, 10)) {
      events.push({
        text: `Réunion "${meeting.title}" analysée`,
        timestamp: new Date(meeting.updated_at),
        color: '#22d3ee'
      });
    }

    events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return events.slice(0, 6).map(e => ({
      text: e.text,
      time: this.relativeTime(e.timestamp),
      color: e.color
    }));
  }

  private relativeTime(date: Date): string {
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.round(diffMs / 60000);
    if (diffMin < 1) return "à l'instant";
    if (diffMin < 60) return `${diffMin} min`;
    const diffH = Math.round(diffMin / 60);
    if (diffH < 24) return `${diffH} h`;
    const diffD = Math.round(diffH / 24);
    return `${diffD} j`;
  }

  private daysAgo(days: number): Date {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  }

  private rangeCutoff(range: AnalyticsRange): Date | null {
    switch (range) {
      case '7d': return this.daysAgo(7);
      case '30d': return this.daysAgo(30);
      case '90d': return this.daysAgo(90);
      default: return null;
    }
  }
}
