import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { MemoryEntry, MemoryStats } from '../../models/memory.model';
import { ChatService } from '../../services/chat.service';

const GROUP_COLORS: Record<string, string> = {
  discovery: '#34d399',
  requirements: '#60a5fa',
  backlog: '#a78bfa',
  delivery: '#fbbf24',
  monitoring: '#f87171',
  meetings: '#22d3ee',
  documents: '#7c77ff',
  autre: '#94a3b8'
};

@Component({
  selector: 'app-memory',
  templateUrl: './memory.component.html',
  styleUrls: ['./memory.component.css']
})
export class MemoryComponent implements OnInit {
  activeSection = 'memory';

  currentProjectId = 0;
  loading = false;

  stats: MemoryStats | null = null;

  constructor(
    private route: ActivatedRoute,
    private chatService: ChatService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.loadStats();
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

  loadStats(): void {
    this.loading = true;
    this.chatService.getMemoryStats(this.currentProjectId).subscribe({
      next: (stats) => {
        this.stats = stats;
        this.loading = false;
      },
      error: () => {
        this.stats = null;
        this.loading = false;
      }
    });
  }

  getBreakdownWidth(count: number): number {
    if (!this.stats?.total) return 0;
    return Math.round((count / this.stats.total) * 100);
  }

  groupColor(group: string): string {
    return GROUP_COLORS[group] ?? GROUP_COLORS['autre'];
  }

  kindLabel(entry: MemoryEntry): string {
    return entry.kind.replace(/_/g, ' ');
  }
}
