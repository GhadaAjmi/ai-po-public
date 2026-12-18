import { AfterViewInit, Component } from '@angular/core';

interface AgentCard {
  name: string;
  role: string;
}

interface PhaseSection {
  id: string;
  icon: string;
  color: string;
  title: string;
  subtitle: string;
  flow: string;
  agents: AgentCard[];
}

@Component({
  selector: 'app-architecture',
  standalone: false,
  templateUrl: './architecture.component.html',
  styleUrl: './architecture.component.css'
})
export class ArchitectureComponent implements AfterViewInit {

  readonly phases: PhaseSection[] = [
    {
      id: 'discovery',
      icon: 'fa-magnifying-glass-chart',
      color: '#34d399',
      title: 'Discovery',
      subtitle: "Comprendre le terrain avant d'écrire la moindre ligne de besoin.",
      flow: 'Intake (prompt, documents, réunions) → VOC Agent + Market Insight Agent (en parallèle) → Synthesis Agent',
      agents: [
        { name: 'VOC Agent', role: "Extrait les signaux utilisateurs (attentes, frustrations) à partir du contexte fourni — documents, réunions, prompt." },
        { name: 'Market Insight Agent', role: 'Analyse concurrents et tendances marché à partir du même brief, enrichi par une recherche web ciblée.' },
        { name: 'Synthesis Agent', role: 'Croise VOC et Market Insight pour produire une liste d\'opportunités produit priorisables.' }
      ]
    },
    {
      id: 'requirements',
      icon: 'fa-clipboard-list',
      color: '#60a5fa',
      title: 'Requirements',
      subtitle: 'Transformer les opportunités en exigences vérifiables.',
      flow: 'Product Vision → Business Requirements → User Story → Acceptance Criteria → Non-Functional Requirements → Risk Analysis',
      agents: [
        { name: 'Product Vision Agent', role: 'Formule la vision produit à partir des opportunités identifiées en Discovery.' },
        { name: 'Business Requirements Agent', role: 'Traduit la vision en exigences métier structurées.' },
        { name: 'User Story Agent', role: 'Génère les User Stories (en tant que / je veux / afin de) rattachées à chaque exigence.' },
        { name: 'Acceptance Criteria Agent', role: 'Rédige les critères d\'acceptation vérifiables de chaque story.' },
        { name: 'Non-Functional Requirements Agent', role: 'Identifie les exigences non-fonctionnelles (performance, sécurité, accessibilité...).' },
        { name: 'Risk Analysis Agent', role: 'Identifie les risques projet en amont, avant le développement.' }
      ]
    },
    {
      id: 'backlog',
      icon: 'fa-list-check',
      color: '#a78bfa',
      title: 'Backlog',
      subtitle: 'Décider quoi construire en premier, et pourquoi.',
      flow: 'Business Value → Dependency Analysis → Prioritization → Roadmap',
      agents: [
        { name: 'Business Value Agent', role: 'Estime la valeur métier (0-100) de chaque story, ancrée sur les opportunités Discovery quand elles existent.' },
        { name: 'Dependency Analysis Agent', role: 'Détecte les dépendances entre stories (bloque / dépend de / lié à).' },
        { name: 'Prioritization Agent', role: 'Établit la priorité et l\'ordre final du backlog, en respectant les dépendances bloquantes.' },
        { name: 'Roadmap Agent', role: 'Regroupe le backlog priorisé en jalons de roadmap.' }
      ]
    },
    {
      id: 'delivery',
      icon: 'fa-rocket',
      color: '#fbbf24',
      title: 'Delivery',
      subtitle: 'Planifier, assigner et vérifier ce qui part en sprint.',
      flow: 'Sprint Planning → Task Assignment → UAT',
      agents: [
        { name: 'Sprint Planning Agent', role: 'Découpe le backlog en sprints, estime les story points et la durée réaliste de chaque sprint.' },
        { name: 'Task Assignment Agent', role: 'Suggère un assigné par story en croisant compétences réelles et charge actuelle de l\'équipe — jamais appliqué sans validation.' },
        { name: 'UAT Agent', role: 'Rédige les scénarios de test de recette de chaque story, à exécuter manuellement avant livraison.' }
      ]
    },
    {
      id: 'monitoring',
      icon: 'fa-chart-line',
      color: '#f87171',
      title: 'Monitoring',
      subtitle: 'Regarder ce qui a réellement été livré, pas ce qui était prévu.',
      flow: 'KPI → Adoption → Risk Monitoring',
      agents: [
        { name: 'KPI Agent', role: 'Met en forme des métriques réelles, calculées en base de données, en indicateurs lisibles.' },
        { name: 'Adoption Agent', role: 'Projette l\'adoption probable, ancrée en priorité sur les retours réels captés en réunion.' },
        { name: 'Risk Monitoring Agent', role: 'Identifie les risques post-livraison à partir des métriques réelles et des dépendances non résolues.' }
      ]
    }
  ];

  ngAfterViewInit(): void {
    this.initRevealObserver();
  }

  private initRevealObserver(): void {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('.arch-rv').forEach(el => observer.observe(el));
  }

  onThemeToggle(): void {
    document.documentElement.classList.toggle('lm');
  }
}
