import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { Project, ProjectMembership, ProjectRequiredSkill, MemberSuggestion, ProjectStatus } from '../../models/project.model';
import { ProjectService } from '../../services/project.service';
import { currentUserCanManageProjects } from '../../models/user.model';
import { DocumentService } from '../../services/document.service';
import { EpicService } from '../../services/epic.service';
import { UserStoryService } from '../../services/user-story.service';
import { PipelineService } from '../../services/pipeline.service';
import { NotificationService } from '../../services/notification.service';
import { SkillService } from '../../services/skill.service';
import { Skill } from '../../models/skill.model';
import { PipelineRun, PipelineStatus } from '../../models/pipeline.model';

const PIPELINE_PHASE_COUNT = 5;

@Component({
  selector: 'app-project-detail',
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.css',
  standalone: false
})
export class ProjectDetailComponent implements OnInit, OnDestroy {

  // ==============================================================
  // PROPRIÉTÉS
  // ==============================================================
  projectId: number = 0;
  project: Project | null = null;
  loading = false;
  error = '';
  changingStatus = false;
  readonly canManage = currentUserCanManageProjects();
  readonly statusOptions: { value: ProjectStatus; label: string }[] = [
    { value: ProjectStatus.DRAFT, label: 'Brouillon' },
    { value: ProjectStatus.ACTIVE, label: 'Actif' },
    { value: ProjectStatus.COMPLETED, label: 'Terminé' },
    { value: ProjectStatus.ARCHIVED, label: 'Archivé' }
  ];

  // Config des rôles pour l'affichage équipe
  roleConfig: Record<string, { label: string; color: string; icon: string }> = {
    OWNER: { label: 'Propriétaire', color: '#8b5cf6', icon: 'fa-solid fa-crown' },
    ADMIN: { label: 'Administrateur', color: '#f59e0b', icon: 'fa-solid fa-shield-halved' },
    PRODUCT_OWNER: { label: 'Product Owner', color: '#a78bfa', icon: 'fa-solid fa-user-tie' },
    DEVELOPER: { label: 'Développeur', color: '#60a5fa', icon: 'fa-solid fa-code' },
    STAKEHOLDER: { label: 'Partie prenante', color: '#34d399', icon: 'fa-solid fa-handshake' },
    VIEWER: { label: 'Observateur', color: '#94a3b8', icon: 'fa-regular fa-eye' }
  };

  // Ateliers IA par phase — chaque carte ouvre le vrai composant de la phase
  phaseLinks = [
    {
      route: 'discovery-lab',
      name: 'Discovery',
      description: 'Analyse la vision, le contexte et le marché pour en extraire des opportunités produit.',
      icon: 'fa-solid fa-magnifying-glass-chart',
      color: '#34d399'
    },
    {
      route: 'requirements-lab',
      name: 'Requirements',
      description: 'Vision produit, exigences métier, user stories et critères d\'acceptation.',
      icon: 'fa-solid fa-clipboard-list',
      color: '#a78bfa'
    },
    {
      route: 'backlog-lab',
      name: 'Backlog',
      description: 'Priorisation par valeur métier, dépendances et roadmap générées par IA.',
      icon: 'fa-solid fa-list-check',
      color: '#60a5fa'
    },
    {
      route: 'delivery-lab',
      name: 'Delivery',
      description: 'Sprints, assignation d\'équipe, scénarios UAT et statut de release.',
      icon: 'fa-solid fa-rocket',
      color: '#f59e0b'
    },
    {
      route: 'monitoring-lab',
      name: 'Monitoring',
      description: 'KPIs réels, estimation d\'adoption et risques post-livraison.',
      icon: 'fa-solid fa-gauge-high',
      color: '#22d3ee'
    }
  ];

  // Actions rapides — pointent vers les vraies pages/actions du système
  quickActions = [
    {
      id: 'import-documents',
      label: 'Importer un document',
      icon: 'fa-solid fa-file-import',
      description: 'Ajoutez des documents sources pour alimenter l\'analyse IA (Discovery, Requirements...).',
      color: 'linear-gradient(135deg, #3b82f6, #2563eb)'
    },
    {
      id: 'run-pipeline',
      label: 'Lancer le pipeline IA',
      icon: 'fa-solid fa-wand-magic-sparkles',
      description: 'Discovery → Requirements → Backlog → Delivery → Monitoring, validés étape par étape.',
      color: 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
    },
    {
      id: 'invite-members',
      label: 'Constituer l\'équipe',
      icon: 'fa-solid fa-user-plus',
      description: 'Ajoutez les membres qui vont collaborer sur ce projet.',
      color: 'linear-gradient(135deg, #10b981, #059669)'
    },
    {
      id: 'open-chat',
      label: 'Ouvrir le Chat IA',
      icon: 'fa-solid fa-comments',
      description: 'Posez des questions sur l\'historique du projet et le "pourquoi" des choix faits.',
      color: 'linear-gradient(135deg, #f59e0b, #d97706)'
    }
  ];

  // Étapes du guide, calculées à partir des vraies statistiques du projet
  guideSteps = [
    {
      step: 1,
      title: 'Importer le cahier des charges',
      description: 'Uploadez le document source (PDF, Word) qui servira de base à l\'analyse',
      icon: 'fa-solid fa-file-import',
      done: false
    },
    {
      step: 2,
      title: 'Vision & objectifs du projet',
      description: 'Renseignez la vision produit et l\'objectif métier dans les informations du projet',
      icon: 'fa-solid fa-magnifying-glass-chart',
      done: false
    },
    {
      step: 3,
      title: 'Génération du backlog',
      description: 'Le pipeline IA structure automatiquement epics, features et user stories',
      icon: 'fa-solid fa-list-check',
      done: false
    },
    {
      step: 4,
      title: 'Delivery & sprints',
      description: 'Sprints planifiés, stories assignées à l\'équipe',
      icon: 'fa-solid fa-rocket',
      done: false
    },
    {
      step: 5,
      title: 'Constituer l\'équipe',
      description: 'Invitez les membres qui vont collaborer sur le backlog et les sprints',
      icon: 'fa-regular fa-calendar',
      done: false
    }
  ];

  // Statistiques réelles du projet
  stats = {
    epics: 0,
    stories: 0,
    members: 0,
    documents: 0,
    progress: 0
  };

  // Suggestion de membres par compétences (IA-assistée, scoring deterministe)
  requiredSkills: ProjectRequiredSkill[] = [];
  availableSkills: Skill[] = [];
  suggestions: MemberSuggestion[] = [];
  suggestionsLoading = false;
  newRequiredSkill: { skill_id: number | null; min_level: string; priority: string } = {
    skill_id: null,
    min_level: 'INTERMEDIATE',
    priority: 'MEDIUM'
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private documentService: DocumentService,
    private epicService: EpicService,
    private userStoryService: UserStoryService,
    private pipelineService: PipelineService,
    private notificationService: NotificationService,
    private skillService: SkillService
  ) {}

  // ==============================================================
  // CYCLE DE VIE
  // ==============================================================

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.projectId = +params['id'];
      if (this.projectId) {
        this.loadProject();
      }
    });
  }

  ngOnDestroy(): void {
    // Nettoyage si nécessaire
  }

  // ==============================================================
  // CHARGEMENT DES DONNÉES
  // ==============================================================

  loadProject(): void {
    this.loading = true;
    this.error = '';

    this.projectService.getProject(this.projectId).subscribe({
      next: (project) => {
        this.project = project;
        this.loading = false;
        this.loadRealStats();
        this.loadRequiredSkills();
        this.loadAvailableSkills();
      },
      error: (error) => {
        this.error = 'Impossible de charger le projet. Veuillez réessayer.';
        this.loading = false;
        console.error('Error loading project:', error);
      }
    });
  }

  loadRealStats(): void {
    if (!this.project) return;

    forkJoin({
      docs: this.documentService.getStats(this.projectId).pipe(catchError(() => of(null))),
      epics: this.epicService.getEpics(this.projectId).pipe(catchError(() => of([]))),
      stories: this.userStoryService.getStories(this.projectId).pipe(catchError(() => of([]))),
      runs: this.pipelineService.listForProject(this.projectId).pipe(catchError(() => of([] as PipelineRun[])))
    }).subscribe(({ docs, epics, stories, runs }) => {
      const validatedPhases = new Set(
        runs.filter(r => r.status === PipelineStatus.VALIDATED).map(r => r.phase)
      ).size;

      const acceptedMembers = (this.project?.memberships || [])
        .filter(m => m.status === 'ACCEPTED').length;

      this.stats = {
        epics: epics.length,
        stories: stories.length,
        members: acceptedMembers,
        documents: docs?.total_documents || 0,
        progress: Math.round((validatedPhases / PIPELINE_PHASE_COUNT) * 100)
      };

      this.updateGuideSteps();
    });
  }

  updateGuideSteps(): void {
    if (!this.project) return;

    const hasDocument = this.stats.documents > 0;
    const hasVision = !!this.project.vision && !!this.project.business_goal;
    const hasBacklog = this.stats.epics > 0 || this.stats.stories > 0;
    const hasDelivery = this.stats.progress >= 80; // Delivery validée = 4/5 phases
    // Plus qu'un seul membre (le propriétaire) => l'équipe a été constituée
    const hasTeam = this.stats.members > 1;

    this.guideSteps = [
      { ...this.guideSteps[0], done: hasDocument },
      { ...this.guideSteps[1], done: hasVision },
      { ...this.guideSteps[2], done: hasBacklog },
      { ...this.guideSteps[3], done: hasDelivery },
      { ...this.guideSteps[4], done: hasTeam }
    ];
  }

  // ==============================================================
  // ACTIONS RAPIDES
  // ==============================================================

  executeQuickAction(actionId: string): void {
    switch (actionId) {
      case 'run-pipeline':
        this.scrollToPipeline();
        break;
      case 'import-documents':
        this.router.navigate(['/project', this.projectId, 'documents']);
        break;
      case 'invite-members':
        this.openInviteMember();
        break;
      case 'open-chat':
        this.router.navigate(['/project', this.projectId, 'chat']);
        break;
      default:
        console.warn('Action inconnue:', actionId);
    }
  }

  scrollToPipeline(): void {
    document.getElementById('pipeline-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  goToPhase(route: string): void {
    this.router.navigate(['/project', this.projectId, route]);
  }

  // ==============================================================
  // ÉQUIPE DU PROJET
  // ==============================================================

  get teamMembers(): ProjectMembership[] {
    return this.project?.memberships || [];
  }

  getMemberInitials(membership: ProjectMembership): string {
    const name = membership.user.full_name || membership.user.username || '?';
    return name
      .split(' ')
      .map(p => p.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  getRoleLabel(role: string): string {
    return this.roleConfig[role]?.label || role;
  }

  getRoleColor(role: string): string {
    return this.roleConfig[role]?.color || '#94a3b8';
  }

  getRoleIcon(role: string): string {
    return this.roleConfig[role]?.icon || 'fa-regular fa-user';
  }

  removeMember(membership: ProjectMembership, event: Event): void {
    event.stopPropagation();
    if (!this.project) return;
    if (!confirm(`Retirer ${membership.user.full_name || membership.user.username} du projet ?`)) return;

    this.projectService.removeMember(this.projectId, membership.id).subscribe({
      next: () => {
        if (this.project?.memberships) {
          this.project.memberships = this.project.memberships.filter(m => m.id !== membership.id);
          this.loadRealStats();
        }
      },
      error: (error) => {
        console.error('Error removing member:', error);
        this.notificationService.error("Impossible de retirer ce membre du projet.");
      }
    });
  }

  /**
   * Invite un membre par email — appelle directement l'API réelle
   * (pas de page dédiée pour l'instant).
   */
  openInviteMember(): void {
    const email = window.prompt('Email de la personne à inviter :');
    if (!email || !email.trim()) return;

    this.projectService.inviteMember(this.projectId, { email: email.trim(), role: 'DEVELOPER' }).subscribe({
      next: (membership) => {
        if (this.project) {
          this.project.memberships = [...(this.project.memberships || []), membership];
          this.loadRealStats();
        }
        this.notificationService.success(`${email.trim()} a été ajouté au projet.`, 'Membre invité');
      },
      error: (err) => {
        this.notificationService.error(err?.error?.detail || `Impossible d'inviter ${email}.`);
      }
    });
  }

  isPending(membership: ProjectMembership): boolean {
    return membership.status === 'PENDING';
  }

  // ==============================================================
  // COMPÉTENCES REQUISES & SUGGESTION DE MEMBRES PAR IA
  // ==============================================================

  loadAvailableSkills(): void {
    this.skillService.getSkills().subscribe({
      next: (skills) => (this.availableSkills = skills),
      error: () => (this.availableSkills = [])
    });
  }

  loadRequiredSkills(): void {
    this.projectService.getRequiredSkills(this.projectId).subscribe({
      next: (skills) => (this.requiredSkills = skills),
      error: () => (this.requiredSkills = [])
    });
  }

  addRequiredSkill(): void {
    if (!this.newRequiredSkill.skill_id) {
      this.notificationService.error('Choisissez une compétence.');
      return;
    }

    this.projectService.addRequiredSkill(this.projectId, {
      skill_id: this.newRequiredSkill.skill_id,
      min_level: this.newRequiredSkill.min_level,
      priority: this.newRequiredSkill.priority
    }).subscribe({
      next: (skill) => {
        this.requiredSkills = [
          ...this.requiredSkills.filter(s => s.skill.id !== skill.skill.id),
          skill
        ];
        this.newRequiredSkill = { skill_id: null, min_level: 'INTERMEDIATE', priority: 'MEDIUM' };
        this.suggestions = []; // la liste precedente ne reflete plus les criteres actuels
      },
      error: () => this.notificationService.error("Impossible d'ajouter cette compétence requise.")
    });
  }

  removeRequiredSkill(skillId: number): void {
    this.projectService.removeRequiredSkill(this.projectId, skillId).subscribe({
      next: () => {
        this.requiredSkills = this.requiredSkills.filter(s => s.skill.id !== skillId);
        this.suggestions = [];
      },
      error: () => this.notificationService.error('Impossible de retirer cette compétence.')
    });
  }

  loadSuggestions(): void {
    if (this.requiredSkills.length === 0) {
      this.notificationService.error(
        'Ajoutez au moins une compétence requise pour obtenir des suggestions.'
      );
      return;
    }

    this.suggestionsLoading = true;
    this.projectService.suggestMembers(this.projectId).subscribe({
      next: (suggestions) => {
        this.suggestions = suggestions;
        this.suggestionsLoading = false;
      },
      error: () => {
        this.suggestionsLoading = false;
        this.notificationService.error('Impossible de calculer les suggestions.');
      }
    });
  }

  inviteSuggested(suggestion: MemberSuggestion): void {
    this.projectService.inviteMember(this.projectId, {
      email: suggestion.user.email,
      role: 'DEVELOPER'
    }).subscribe({
      next: (membership) => {
        if (this.project) {
          this.project.memberships = [...(this.project.memberships || []), membership];
        }
        this.suggestions = this.suggestions.filter(s => s.user.id !== suggestion.user.id);
        this.notificationService.success(
          `Invitation envoyée à ${suggestion.user.full_name || suggestion.user.email}.`,
          'Invitation envoyée'
        );
      },
      error: (err) => {
        this.notificationService.error(
          err?.error?.detail || `Impossible d'inviter ${suggestion.user.full_name}.`
        );
      }
    });
  }

  // ==============================================================
  // HELPERS POUR LE TEMPLATE
  // ==============================================================

  getProjectStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'DRAFT': 'Brouillon',
      'ACTIVE': 'Actif',
      'COMPLETED': 'Terminé',
      'ARCHIVED': 'Archivé'
    };
    return labels[status] || status;
  }

  getProjectStatusClass(status: string): string {
    const classes: Record<string, string> = {
      'DRAFT': 'swarn',
      'ACTIVE': 'son',
      'COMPLETED': 'sinfo',
      'ARCHIVED': ''
    };
    return classes[status] || 'sinfo';
  }

  // ==============================================================
  // NAVIGATION
  // ==============================================================

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  goToBacklog(): void {
    this.router.navigate(['/project', this.projectId, 'backlog-board']);
  }

  // ==============================================================
  // MODIFIER / SUPPRIMER LE PROJET
  // ==============================================================

  changeStatus(newStatus: string): void {
    if (!this.project || !this.canManage || this.project.status === newStatus || this.changingStatus) return;

    this.changingStatus = true;
    this.projectService.updateProject(this.projectId, { status: newStatus as ProjectStatus }).subscribe({
      next: (updated) => {
        if (this.project) this.project.status = updated.status;
        this.changingStatus = false;
        this.notificationService.success(
          `Statut du projet passé à « ${this.getProjectStatusLabel(updated.status)} ».`
        );
      },
      error: (err) => {
        this.changingStatus = false;
        this.notificationService.error(err?.error?.detail || 'Impossible de changer le statut du projet.');
      }
    });
  }

  deleteProject(): void {
    if (!this.project || !this.canManage) return;
    if (!confirm(`Supprimer définitivement le projet « ${this.project.name} » ? Cette action est irréversible.`)) return;

    this.projectService.deleteProject(this.projectId).subscribe({
      next: () => {
        this.notificationService.success('Projet supprimé.');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.notificationService.error(err?.error?.detail || 'Impossible de supprimer ce projet.');
      }
    });
  }
}
