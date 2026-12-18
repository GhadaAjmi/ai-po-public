import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { IEpic } from '../../models/epic.model';
import { EpicService } from '../../services/epic.service';

interface EpicItem {
  id: number;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  priorityClass: string;
  status: 'Approved' | 'Review' | 'Draft';
  statusClass: string;
  progress: number;
  stories: number;
  value: number;
  color: string;
}

const EPIC_COLORS = ['#7c77ff', '#a855f7', '#22d3ee', '#34d399', '#f59e0b', '#ec4899'];

@Component({
  selector: 'app-epics',
  templateUrl: './epics.component.html',
  styleUrls: ['./epics.component.css']
})
export class EpicsComponent implements OnInit {
  activeSection = 'epics';
  searchTerm = '';
  selectedStatus = 'All';

  currentProjectId = 0;
  epics: EpicItem[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private epicService: EpicService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.loadEpics();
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

  private loadEpics(): void {
    this.epicService.getEpics(this.currentProjectId).subscribe({
      next: (epics) => this.epics = epics.map(epic => this.toEpicItem(epic)),
      error: () => this.epics = []
    });
  }

  private toEpicItem(epic: IEpic): EpicItem {
    const progress = epic.stories_count
      ? Math.round((epic.stories_done_count / epic.stories_count) * 100)
      : 0;

    return {
      id: epic.id,
      title: epic.title,
      description: epic.description,
      priority: this.priorityLabel(epic.priority),
      priorityClass: this.priorityClassOf(epic.priority),
      status: this.statusLabel(epic.status),
      statusClass: this.statusClassOf(epic.status),
      progress,
      stories: epic.stories_count,
      value: epic.business_value,
      color: EPIC_COLORS[epic.id % EPIC_COLORS.length]
    };
  }

  private priorityLabel(priority: string): 'High' | 'Medium' | 'Low' {
    if (priority === 'HIGH' || priority === 'CRITICAL') return 'High';
    if (priority === 'MEDIUM') return 'Medium';
    return 'Low';
  }

  private priorityClassOf(priority: string): string {
    if (priority === 'HIGH' || priority === 'CRITICAL') return 'priority-high';
    if (priority === 'MEDIUM') return 'priority-medium';
    return 'priority-low';
  }

  private statusLabel(status: string): 'Approved' | 'Review' | 'Draft' {
    if (status === 'DONE') return 'Approved';
    if (status === 'IN_PROGRESS' || status === 'READY') return 'Review';
    return 'Draft';
  }

  private statusClassOf(status: string): string {
    if (status === 'DONE') return 'done';
    if (status === 'IN_PROGRESS' || status === 'READY') return 'progress';
    return 'todo';
  }

  get filteredEpics(): EpicItem[] {
    return this.epics.filter((epic) => {
      const matchesSearch =
        epic.title.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        epic.description.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchesStatus =
        this.selectedStatus === 'All' || epic.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  get totalStories(): number {
    return this.epics.reduce((sum, epic) => sum + epic.stories, 0);
  }

  get averageProgress(): number {
    if (this.epics.length === 0) return 0;
    const total = this.epics.reduce((sum, epic) => sum + epic.progress, 0);
    return Math.round(total / this.epics.length);
  }

  get approvedEpics(): number {
    return this.epics.filter((epic) => epic.status === 'Approved').length;
  }

  generateEpic(): void {
    this.router.navigate(['/project', this.currentProjectId, 'requirements-lab']);
  }
}
