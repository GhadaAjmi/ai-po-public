import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IUserStory, IUserStoryDetail } from '../../models/user-story.model';
import { UserStoryService } from '../../services/user-story.service';
import { NotificationService } from '../../services/notification.service';

type MoscowColumn = 'Must Have' | 'Should Have' | 'Could Have' | "Won't Have";

@Component({
  selector: 'app-backlog',
  templateUrl: './backlog.component.html',
  styleUrls: ['./backlog.component.css']
})
export class BacklogComponent implements OnInit {
  activeSection = 'backlog';

  currentProjectId = 0;
  loading = false;

  searchTerm = '';
  selectedPriority = 'All';
  selectedColumn = 'All';

  stories: IUserStory[] = [];

  expandedStoryId: number | null = null;
  storyDetail: IUserStoryDetail | null = null;
  loadingDetail = false;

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
        this.notificationService.error('Impossible de charger les user stories.');
      }
    });
  }

  moscowColumn(story: IUserStory): MoscowColumn {
    if (story.priority === 'CRITICAL' || story.priority === 'HIGH') return 'Must Have';
    if (story.priority === 'MEDIUM') return 'Should Have';
    return 'Could Have';
  }

  columnClass(story: IUserStory): string {
    switch (this.moscowColumn(story)) {
      case 'Must Have': return 'must-have';
      case 'Should Have': return 'should-have';
      case 'Could Have': return 'could-have';
      default: return 'wont-have';
    }
  }

  priorityClass(priority: string): string {
    if (priority === 'CRITICAL' || priority === 'HIGH') return 'priority-high';
    if (priority === 'MEDIUM') return 'priority-medium';
    return 'priority-low';
  }

  get filteredBacklogItems(): IUserStory[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.stories.filter((story) => {
      const matchesSearch =
        !term ||
        story.title.toLowerCase().includes(term) ||
        story.description.toLowerCase().includes(term) ||
        (story.epic_title || '').toLowerCase().includes(term);

      const matchesPriority =
        this.selectedPriority === 'All' || story.priority === this.selectedPriority;

      const matchesColumn =
        this.selectedColumn === 'All' || this.moscowColumn(story) === this.selectedColumn;

      return matchesSearch && matchesPriority && matchesColumn;
    });
  }

  toggleStory(story: IUserStory): void {
    if (this.expandedStoryId === story.id) {
      this.expandedStoryId = null;
      this.storyDetail = null;
      return;
    }

    this.expandedStoryId = story.id;
    this.storyDetail = null;
    this.loadingDetail = true;

    this.userStoryService.getStoryDetail(story.id).subscribe({
      next: (detail) => {
        this.storyDetail = detail;
        this.loadingDetail = false;
      },
      error: () => {
        this.loadingDetail = false;
        this.notificationService.error("Impossible de charger les critères d'acceptation.");
      }
    });
  }

  get mustHaveCount(): number {
    return this.stories.filter((story) => this.moscowColumn(story) === 'Must Have').length;
  }

  get totalEffort(): number {
    return this.stories.reduce((total, story) => total + (story.story_points || 0), 0);
  }

  get averageValue(): number {
    if (this.stories.length === 0) return 0;
    const total = this.stories.reduce((sum, story) => sum + (story.business_value || 0), 0);
    return Math.round(total / this.stories.length);
  }
}
