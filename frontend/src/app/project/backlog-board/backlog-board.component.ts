import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IUserStory, UserStoryStatus } from '../../models/user-story.model';
import { UserStoryService } from '../../services/user-story.service';
import { NotificationService } from '../../services/notification.service';

interface BoardColumn {
  status: UserStoryStatus;
  title: string;
  icon: string;
}

const COLUMNS: BoardColumn[] = [
  { status: 'DRAFT', title: 'Brouillon', icon: 'fa-pen' },
  { status: 'READY', title: 'Prêt', icon: 'fa-flag' },
  { status: 'IN_PROGRESS', title: 'En cours', icon: 'fa-spinner' },
  { status: 'BLOCKED', title: 'Bloqué', icon: 'fa-hand' },
  { status: 'DONE', title: 'Terminé', icon: 'fa-circle-check' }
];

@Component({
  selector: 'app-backlog-board',
  standalone: false,
  templateUrl: './backlog-board.component.html',
  styleUrls: ['./backlog-board.component.css']
})
export class BacklogBoardComponent implements OnInit {
  activeSection = 'backlog-board';

  readonly columns = COLUMNS;
  readonly statusOptions = COLUMNS;

  currentProjectId = 0;
  stories: IUserStory[] = [];
  loading = false;
  updatingId: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private userStoryService: UserStoryService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.loadStories();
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

  loadStories(): void {
    this.loading = true;
    this.userStoryService.getStories(this.currentProjectId).subscribe({
      next: (stories) => {
        this.stories = stories;
        this.loading = false;
      },
      error: () => {
        this.stories = [];
        this.loading = false;
      }
    });
  }

  storiesFor(status: UserStoryStatus): IUserStory[] {
    return this.stories.filter(s => s.status === status);
  }

  changeStatus(story: IUserStory, status: UserStoryStatus): void {
    if (story.status === status || this.updatingId) return;

    this.updatingId = story.id;
    const previousStatus = story.status;
    story.status = status;

    this.userStoryService.updateStatus(story.id, status).subscribe({
      next: () => {
        this.updatingId = null;
        this.notificationService.success(`"${story.title}" déplacée vers "${this.columnTitle(status)}".`);
      },
      error: () => {
        story.status = previousStatus;
        this.updatingId = null;
        this.notificationService.error('Échec de la mise à jour du statut.');
      }
    });
  }

  private columnTitle(status: UserStoryStatus): string {
    return this.columns.find(c => c.status === status)?.title || status;
  }

  priorityClass(priority: string): string {
    if (priority === 'CRITICAL' || priority === 'HIGH') return 'failed';
    if (priority === 'MEDIUM') return 'progress';
    return 'todo';
  }
}
