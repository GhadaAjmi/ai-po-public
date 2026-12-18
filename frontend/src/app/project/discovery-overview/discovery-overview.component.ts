import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import {
  DiscoveryOutput,
  MarketCompetitorDraft,
  MarketTrendDraft,
  OpportunityDraft,
  PipelinePhase,
  PipelineRun,
  PipelineStatus,
  VocOpportunityDraft
} from '../../models/pipeline.model';
import { PipelineService } from '../../services/pipeline.service';

interface ImpactGroup {
  level: 'high' | 'medium' | 'low';
  label: string;
  items: OpportunityDraft[];
}

const IMPACT_META: Record<string, { label: string; color: string }> = {
  high: { label: 'Impact fort', color: '#f87171' },
  medium: { label: 'Impact moyen', color: '#fbbf24' },
  low: { label: 'Impact faible', color: '#94a3b8' }
};

const POSITIONING_META: Record<string, { label: string; color: string }> = {
  direct: { label: 'Concurrent direct', color: '#f87171' },
  indirect: { label: 'Concurrent indirect', color: '#fbbf24' },
  substitute: { label: 'Alternative', color: '#94a3b8' }
};

@Component({
  selector: 'app-discovery-overview',
  standalone: false,
  templateUrl: './discovery-overview.component.html',
  styleUrl: './discovery-overview.component.css'
})
export class DiscoveryOverviewComponent implements OnInit {
  activeSection = 'discovery-overview';

  currentProjectId = 0;
  loading = false;
  run: PipelineRun | null = null;

  constructor(
    private route: ActivatedRoute,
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
    this.pipelineService.listForProject(this.currentProjectId).subscribe({
      next: (runs) => {
        this.run = [...runs]
          .filter(r => r.phase === PipelinePhase.DISCOVERY && r.status === PipelineStatus.VALIDATED)
          .sort((a, b) => new Date(b.validated_at || 0).getTime() - new Date(a.validated_at || 0).getTime())[0] ?? null;
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  get output(): DiscoveryOutput | null {
    return (this.run?.output as DiscoveryOutput) ?? null;
  }

  get groupedOpportunities(): ImpactGroup[] {
    const opportunities = this.output?.opportunities ?? [];
    return (['high', 'medium', 'low'] as const)
      .map(level => ({
        level,
        label: IMPACT_META[level].label,
        items: opportunities.filter(o => o.estimated_impact === level)
      }))
      .filter(group => group.items.length > 0);
  }

  get vocOpportunities(): VocOpportunityDraft[] {
    return this.output?.voc_opportunities ?? [];
  }

  get marketTrends(): MarketTrendDraft[] {
    return this.output?.market_trends ?? [];
  }

  get marketCompetitors(): MarketCompetitorDraft[] {
    return this.output?.market_competitors ?? [];
  }

  impactColor(level: string): string {
    return IMPACT_META[level]?.color ?? '#94a3b8';
  }

  positioningMeta(positioning: string): { label: string; color: string } {
    return POSITIONING_META[positioning] ?? { label: positioning, color: '#94a3b8' };
  }

  confidencePercent(confidence: number): number {
    return Math.round(Math.min(1, Math.max(0, confidence)) * 100);
  }
}
