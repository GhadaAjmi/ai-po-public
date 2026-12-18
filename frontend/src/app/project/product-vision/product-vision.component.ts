import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { PipelinePhase, PipelineStatus, RequirementsOutput } from '../../models/pipeline.model';
import { PipelineService } from '../../services/pipeline.service';

type VisionTab = 'vision' | 'functional' | 'nonfunctional' | 'actors' | 'risks';

interface Requirement {
  id: string;
  title: string;
  description: string;
  status: 'Approved' | 'Review' | 'Draft';
  priority: 'High' | 'Medium' | 'Low';
  priorityClass: string;
}

interface NfrGroup {
  category: string;
  icon: string;
  items: string[];
}

interface Actor {
  name: string;
  icon: string;
  color: string;
  actions: string[];
}

interface RiskItem {
  id: string;
  title: string;
  impact: string;
  probability: string;
  mitigation: string;
}

const ACTOR_STYLES = [
  { icon: 'fa-user-tie', color: '#7c77ff' },
  { icon: 'fa-bullseye', color: '#a855f7' },
  { icon: 'fa-chart-line', color: '#22d3ee' },
  { icon: 'fa-robot', color: '#10b981' },
  { icon: 'fa-briefcase', color: '#f59e0b' },
  { icon: 'fa-users', color: '#ec4899' }
];

const NFR_ICONS: Record<string, string> = {
  'performance': 'fa-bolt',
  'sécurité': 'fa-shield-halved',
  'securite': 'fa-shield-halved',
  'fiabilité': 'fa-circle-check',
  'fiabilite': 'fa-circle-check',
  'utilisabilité': 'fa-wand-magic-sparkles',
  'utilisabilite': 'fa-wand-magic-sparkles'
};

@Component({
  selector: 'app-product-vision',
  templateUrl: './product-vision.component.html',
  styleUrls: ['./product-vision.component.css']
})
export class ProductVisionComponent implements OnInit {
  activeSection = 'vision';
  activeTab: VisionTab = 'vision';

  currentProjectId = 0;

  productVision = {
    name: '',
    tagline: '',
    problem: '',
    solution: '',
    targetUsers: [] as string[],
    businessValue: [] as string[]
  };

  functionalRequirements: Requirement[] = [];
  nonFunctionalRequirements: NfrGroup[] = [];
  actors: Actor[] = [];
  risks: RiskItem[] = [];

  constructor(
    private route: ActivatedRoute,
    private pipelineService: PipelineService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.pipelineService.listForProject(this.currentProjectId).subscribe({
      next: (runs) => {
        const run = runs.find(r => r.phase === PipelinePhase.REQUIREMENTS
          && (r.status === PipelineStatus.COMPLETED || r.status === PipelineStatus.VALIDATED));
        if (!run) return;

        const approved = run.status === PipelineStatus.VALIDATED;
        this.applyOutput(run.output as RequirementsOutput, approved);
      }
    });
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

  private applyOutput(output: RequirementsOutput, approved: boolean): void {
    const vision = output.product_vision;

    if (vision) {
      this.productVision = {
        name: vision.name,
        tagline: vision.tagline,
        problem: vision.problem,
        solution: vision.solution,
        targetUsers: (vision.personas || []).map(p => p.name),
        businessValue: vision.business_value || []
      };

      this.actors = (vision.personas || []).map((p, i) => ({
        name: p.name,
        icon: ACTOR_STYLES[i % ACTOR_STYLES.length].icon,
        color: ACTOR_STYLES[i % ACTOR_STYLES.length].color,
        actions: p.actions
      }));
    }

    this.functionalRequirements = (output.business_requirements || []).map((req, i) => ({
      id: `FR-${String(i + 1).padStart(2, '0')}`,
      title: req.title,
      description: req.description,
      status: approved ? 'Approved' : 'Review',
      priority: this.priorityLabel(req.priority),
      priorityClass: this.priorityClassOf(req.priority)
    }));

    this.nonFunctionalRequirements = (output.non_functional_requirements || []).map(cat => ({
      category: cat.category,
      icon: NFR_ICONS[cat.category.toLowerCase()] || 'fa-gear',
      items: cat.items
    }));

    this.risks = (output.risks || []).map((risk, i) => ({
      id: `R-${String(i + 1).padStart(2, '0')}`,
      title: risk.title,
      impact: risk.impact,
      probability: risk.probability,
      mitigation: risk.mitigation
    }));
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

  setTab(tab: VisionTab): void {
    this.activeTab = tab;
  }

  get approvedRequirements(): number {
    return this.functionalRequirements.filter((req) => req.status === 'Approved').length;
  }

  get reviewRequirements(): number {
    return this.functionalRequirements.filter((req) => req.status === 'Review').length;
  }

  get draftRequirements(): number {
    return this.functionalRequirements.filter((req) => req.status === 'Draft').length;
  }

  getStatusClass(status: string): string {
    if (status === 'Approved') {
      return 'status-approved';
    }

    if (status === 'Review') {
      return 'status-review';
    }

    return 'status-draft';
  }
}
