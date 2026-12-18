import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import Chart from 'chart.js/auto';

import { MonitoringOutput, PipelinePhase, PipelineRun, PipelineStatus } from '../../models/pipeline.model';
import { PipelineService } from '../../services/pipeline.service';

@Component({
  selector: 'app-monitoring-dashboard',
  standalone: false,
  templateUrl: './monitoring-dashboard.component.html',
  styleUrls: ['./monitoring-dashboard.component.css']
})
export class MonitoringDashboardComponent implements OnInit, OnDestroy {
  activeSection = 'monitoring-dashboard';

  readonly PipelineStatus = PipelineStatus;

  currentProjectId = 0;
  loading = false;

  run: PipelineRun | null = null;

  private velocityChart: Chart | null = null;
  private riskChart: Chart | null = null;

  constructor(
    private route: ActivatedRoute,
    private pipelineService: PipelineService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.loading = true;

    this.pipelineService.listForProject(this.currentProjectId).subscribe({
      next: (runs) => {
        const sorted = [...runs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        this.run = sorted.find(r => r.phase === PipelinePhase.MONITORING && !!r.output) ?? null;
        this.loading = false;
        setTimeout(() => this.renderCharts(), 0);
      },
      error: () => this.loading = false
    });
  }

  ngOnDestroy(): void {
    this.velocityChart?.destroy();
    this.riskChart?.destroy();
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

  get output(): MonitoringOutput | null {
    return (this.run?.output as MonitoringOutput) ?? null;
  }

  statusLabel(): string {
    switch (this.run?.status) {
      case PipelineStatus.COMPLETED: return 'Terminé — à valider';
      case PipelineStatus.FAILED: return 'Échec';
      case PipelineStatus.VALIDATED: return 'Validé';
      default: return '';
    }
  }

  statusClass(): string {
    switch (this.run?.status) {
      case PipelineStatus.COMPLETED: return 'progress';
      case PipelineStatus.FAILED: return 'failed';
      case PipelineStatus.VALIDATED: return 'done';
      default: return 'todo';
    }
  }

  trendIcon(trend: string): string {
    const t = (trend || '').toLowerCase();
    if (t.includes('up') || t.includes('hausse') || t.includes('+')) return 'fa-solid fa-arrow-trend-up';
    if (t.includes('down') || t.includes('baisse') || t.includes('-')) return 'fa-solid fa-arrow-trend-down';
    return 'fa-solid fa-minus';
  }

  severityClass(level: string): string {
    const l = (level || '').toLowerCase();
    if (l === 'high') return 'sev-high';
    if (l === 'medium') return 'sev-medium';
    return 'sev-low';
  }

  private renderCharts(): void {
    this.renderVelocityChart();
    this.renderRiskChart();
  }

  private renderVelocityChart(): void {
    const el = document.getElementById('monVelocityChart') as HTMLCanvasElement;
    const metrics = this.output?.real_metrics;
    if (!el || !metrics || !metrics.sprints?.length) {
      this.velocityChart?.destroy();
      return;
    }

    this.velocityChart?.destroy();

    this.velocityChart = new Chart(el, {
      type: 'bar',
      data: {
        labels: metrics.sprints.map(s => s.name),
        datasets: [
          { label: 'Prévu (pts)', data: metrics.sprints.map(s => s.planned_points), backgroundColor: 'rgba(139, 92, 246, .5)' },
          { label: 'Réalisé (pts)', data: metrics.sprints.map(s => s.completed_points), backgroundColor: 'rgba(52, 211, 153, .7)' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  private renderRiskChart(): void {
    const el = document.getElementById('monRiskChart') as HTMLCanvasElement;
    const risks = this.output?.risks ?? [];
    if (!el || !risks.length) {
      this.riskChart?.destroy();
      return;
    }

    this.riskChart?.destroy();

    const counts = { High: 0, Medium: 0, Low: 0 };
    for (const r of risks) {
      if (r.impact === 'High') counts.High++;
      else if (r.impact === 'Medium') counts.Medium++;
      else counts.Low++;
    }

    this.riskChart = new Chart(el, {
      type: 'doughnut',
      data: {
        labels: ['Impact élevé', 'Impact moyen', 'Impact faible'],
        datasets: [{
          data: [counts.High, counts.Medium, counts.Low],
          backgroundColor: ['#f87171', '#fbbf24', '#94a3b8']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
}
