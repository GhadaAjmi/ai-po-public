// ================================================================
// COMPOSANT : TABLEAU DE BORD PRODUCT OWNER
// ================================================================
// Ce composant gère l'interface principale du Product Owner :
// - Affichage du profil utilisateur
// - Gestion des projets (CRUD)
// - Gestion des skills (CRUD)
// - Tableau de bord avec statistiques
// ================================================================

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

// ================================================================
// IMPORTS DES MODULES ET SERVICES
// ================================================================
import { LayoutModule } from '../layout/layout.module';
import { ProjectService } from '../services/project.service';
import { SkillService } from '../services/skill.service';
import { EnumUtilsService, EnumOption } from '../services/enum-utils.service';

// ================================================================
// IMPORTS DES MODELES
// ================================================================
import { Skill, UserSkill, SkillCategory } from '../models/skill.model';
import {
  Project,
  CreateProjectRequest,
  ProductType,
  ProjectMethodology,
  ProjectPriority,
  ProjectStatus
} from '../models/project.model';
import { User } from '../models/user.model';

// ================================================================
// COMPOSANT PRINCIPAL
// ================================================================
@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  imports: [LayoutModule, CommonModule, FormsModule]
})
export class DashboardComponent implements OnInit {

  // ==============================================================
  // ÉTATS DES MODALS
  // ==============================================================
  showProfileModal = false;          // Modal de modification du profil
  showProjectModal = false;          // Modal de création de projet
  showSkillModal = false;           // Modal d'ajout de skill
  showCreateSkillModal = false;     // Modal de création de skill

  // ==============================================================
  // ÉTATS DE CHARGEMENT ET ERREURS
  // ==============================================================
  loadingProjects = false;          // Indicateur de chargement des projets
  loadingSkills = false;            // Indicateur de chargement des skills
  projectError = '';                // Message d'erreur pour les projets
  skillError = '';                  // Message d'erreur pour les skills

  // ==============================================================
  // DONNÉES UTILISATEUR
  // ==============================================================
  organizationName = '';            // Nom de l'organisation de l'utilisateur

  currentUser: User = {
    id: 0,
    email: '',
    username: '',
    first_name: '',
    last_name: '',
    full_name: '',
    role: '',
    avatar: null,
    organization: '',
    created_at: null,
    updated_at: null
  };

  // ==============================================================
  // FORMULAIRES
  // ==============================================================

  /** Formulaire de modification du profil */
  profileForm = {
    full_name: '',
    email: '',
    organization: ''
  };

  /** Formulaire de création de projet */
  projectForm: CreateProjectRequest = {
    organization: this.currentUser.organization ? Number(this.currentUser.organization) : 0,
    name: '',
    description: '',
    vision: '',
    business_goal: '',
    status: ProjectStatus.DRAFT,
    methodology: ProjectMethodology.SCRUM,
    product_type: ProductType.AI,
    priority: ProjectPriority.MEDIUM,
    start_date: null,
    end_date: null,
    memberships: []
  };

  /** Formulaire d'ajout de skill au profil */
  skillForm = {
    skill: null as number | null,
    level: 'BEGINNER',
    years_of_experience: 0,
    certified: false
  };

  /** Formulaire de création de nouveau skill */
  createSkillForm: { name: string; category: SkillCategory | '' } = {
    name: '',
    category: ''
  };

  // ==============================================================
  // LISTES DE DONNÉES
  // ==============================================================
  projects: Project[] = [];          // Liste des projets de l'utilisateur
  skills: Skill[] = [];             // Liste des skills disponibles
  userSkills: UserSkill[] = [];     // Liste des skills de l'utilisateur

  // ==============================================================
  // OPTIONS DES ENUMS (DYNAMIQUES)
  // ==============================================================
  /**
   * Options pour le statut du projet
   * Générées dynamiquement à partir de l'enum ProjectStatus
   */
  statusOptions: EnumOption<ProjectStatus>[] = [];

  /**
   * Options pour la méthodologie de projet
   * Générées dynamiquement à partir de l'enum ProjectMethodology
   */
  methodologyOptions: EnumOption<ProjectMethodology>[] = [];

  /**
   * Options pour le type de produit
   * Générées dynamiquement à partir de l'enum ProductType
   */
  productTypeOptions: EnumOption<ProductType>[] = [];

  /**
   * Options pour la priorité du projet
   * Générées dynamiquement à partir de l'enum ProjectPriority
   */
  priorityOptions: EnumOption<ProjectPriority>[] = [];

  // ==============================================================
  // CATÉGORIES DE SKILLS
  // ==============================================================
  skillCategories = [
    { value: SkillCategory.FRONTEND, label: 'Frontend' },
    { value: SkillCategory.BACKEND, label: 'Backend' },
    { value: SkillCategory.DATABASE, label: 'Database' },
    { value: SkillCategory.DEVOPS, label: 'DevOps' },
    { value: SkillCategory.AI, label: 'Artificial Intelligence' },
    { value: SkillCategory.AGILE, label: 'Agile' },
    { value: SkillCategory.TESTING, label: 'Testing' },
    { value: SkillCategory.CLOUD, label: 'Cloud' },
    { value: SkillCategory.OTHER, label: 'Other' }
  ];

  // ==============================================================
  // CONSTRUCTEUR
  // ==============================================================
  constructor(
    private router: Router,
    private projectService: ProjectService,
    private skillService: SkillService,
    private enumUtils: EnumUtilsService    // Service de gestion des enums
  ) {}

  // ==============================================================
  // CYCLE DE VIE - INITIALISATION
  // ==============================================================
  ngOnInit(): void {
    // 1. Charger les données utilisateur depuis le localStorage
    this.loadCurrentUser();

    // 2. Initialiser les options des enums pour les selects dynamiques
    this.initializeEnumOptions();

    // 3. Charger les données depuis l'API
    this.loadProjects();
    this.loadSkills();
    this.loadUserSkills();
  }

  // ==============================================================
  // MÉTHODES D'INITIALISATION
  // ==============================================================

  /**
   * Initialise les options des enums pour les selects dynamiques
   * Utilise le service EnumUtilsService pour générer les options
   */
  private initializeEnumOptions(): void {
    this.statusOptions = this.enumUtils.getProjectStatusOptions();
    this.methodologyOptions = this.enumUtils.getProjectMethodologyOptions();
    this.productTypeOptions = this.enumUtils.getProductTypeOptions();
    this.priorityOptions = this.enumUtils.getProjectPriorityOptions();
  }

  // ==============================================================
  // CHARGEMENT DES DONNÉES
  // ==============================================================

  /**
   * Charge les données de l'utilisateur depuis le localStorage
   * Récupère également le nom de l'organisation
   */
  loadCurrentUser(): void {
    const storedUser = localStorage.getItem('user');
    const storedOrganizationName = localStorage.getItem('organization_name');

    if (storedUser) {
      this.currentUser = {
        ...this.currentUser,
        ...JSON.parse(storedUser)
      };
    }

    this.organizationName = storedOrganizationName || String(this.currentUser.organization || '');

    // Initialiser le formulaire de profil avec les données chargées
    this.profileForm = {
      full_name: this.currentUser.full_name || `${this.currentUser.first_name} ${this.currentUser.last_name}`.trim(),
      email: this.currentUser.email,
      organization: this.organizationName
    };
  }

  /**
   * Charge la liste des projets depuis l'API
   * Met à jour l'état de chargement et gère les erreurs
   */
  loadProjects(): void {
    this.loadingProjects = true;
    this.projectError = '';

    this.projectService.getProjects().subscribe({
      next: (projects) => {
        this.projects = projects;
        this.loadingProjects = false;
      },
      error: () => {
        this.projectError = 'Impossible de charger les projets.';
        this.loadingProjects = false;
      }
    });
  }

  /**
   * Charge la liste des skills disponibles depuis l'API
   */
  loadSkills(): void {
    this.loadingSkills = true;
    this.skillError = '';

    this.skillService.getSkills().subscribe({
      next: (skills) => {
        this.skills = skills;
        this.loadingSkills = false;
      },
      error: () => {
        this.skillError = 'Impossible de charger les skills.';
        this.loadingSkills = false;
      }
    });
  }

  /**
   * Charge la liste des skills de l'utilisateur depuis l'API
   */
  loadUserSkills(): void {
    this.skillService.getUserSkills().subscribe({
      next: (userSkills) => {
        this.userSkills = userSkills;
      },
      error: () => {
        this.skillError = 'Impossible de charger les skills utilisateur.';
      }
    });
  }

  // ==============================================================
  // GESTION DU PROFIL
  // ==============================================================

  /**
   * Ouvre le modal de modification du profil
   * Initialise le formulaire avec les données actuelles
   */
  openEditProfile(): void {
    this.profileForm = {
      full_name: this.currentUser.full_name || `${this.currentUser.first_name} ${this.currentUser.last_name}`.trim(),
      email: this.currentUser.email,
      organization: this.organizationName
    };

    this.showProfileModal = true;
  }

  /**
   * Sauvegarde les modifications du profil
   * Met à jour l'utilisateur et le localStorage
   */
  saveProfile(): void {
    // Mettre à jour l'utilisateur courant
    this.currentUser = {
      ...this.currentUser,
      full_name: this.profileForm.full_name,
      email: this.profileForm.email,
      organization: this.profileForm.organization
    };

    this.organizationName = this.profileForm.organization;

    // Persister les données
    localStorage.setItem('user', JSON.stringify(this.currentUser));
    localStorage.setItem('organization_name', this.organizationName);

    this.closeModals();
  }

  // ==============================================================
  // GESTION DES PROJETS
  // ==============================================================

  /**
   * Ouvre le modal de création de projet
   * Initialise le formulaire avec les valeurs par défaut
   */
  openAddProject(): void {
    this.projectForm = {
      organization: this.currentUser.organization ? Number(this.currentUser.organization) : 0,
      name: '',
      description: '',
      vision: '',
      business_goal: '',
      status: ProjectStatus.DRAFT,
      methodology: ProjectMethodology.SCRUM,
      product_type: ProductType.AI,
      priority: ProjectPriority.MEDIUM,
      start_date: null,
      end_date: null,
      memberships: []
    };

    this.projectError = '';
    this.showProjectModal = true;
  }

  /**
   * Crée un nouveau projet via l'API
   * Ajoute le projet à la liste locale en cas de succès
   */
  addProject(): void {
    // Validation : le nom est obligatoire
    if (!this.projectForm.name.trim()) {
      this.projectError = 'Le nom du projet est obligatoire.';
      return;
    }

    this.projectService.createProject(this.projectForm).subscribe({
      next: (project) => {
        // Ajouter le projet en tête de liste
        this.projects = [project, ...this.projects];
        this.closeModals();
      },
      error: () => {
        this.projectError = 'Impossible de créer le projet.';
      }
    });
  }

  /**
   * Navigue vers la page de détail d'un projet
   * @param project - Le projet à consulter
   */
  consultProject(project: any): void {
    this.router.navigate(['/project', project.id]);
  }

  /**
   * Navigue vers le backlog d'un projet
   * @param project - Le projet dont on veut voir le backlog
   */
  goToBacklog(project: any): void {
    this.router.navigate(['/project', project.id, 'backlog-board']);
  }

  // ==============================================================
  // GESTION DES SKILLS
  // ==============================================================

  /**
   * Ouvre le modal d'ajout de skill au profil
   * Initialise le formulaire avec les valeurs par défaut
   */
  openAddSkill(): void {
    this.skillForm = {
      skill: null,
      level: 'BEGINNER',
      years_of_experience: 0,
      certified: false
    };

    this.skillError = '';
    this.showSkillModal = true;
  }

  /**
   * Ajoute un skill au profil de l'utilisateur via l'API
   */
  addUserSkill(): void {
    // Validation : un skill doit être sélectionné
    if (!this.skillForm.skill) {
      this.skillError = 'Veuillez sélectionner un skill.';
      return;
    }

    this.skillService.addUserSkill({
      skill: this.skillForm.skill,
      level: this.skillForm.level,
      user: this.currentUser.id,
      years_of_experience: this.skillForm.years_of_experience,
      certified: this.skillForm.certified
    }).subscribe({
      next: (userSkill) => {
        this.userSkills = [userSkill, ...this.userSkills];
        this.closeModals();
      },
      error: () => {
        this.skillError = 'Impossible d\'ajouter ce skill au profil.';
      }
    });
  }

  /**
   * Ouvre le modal de création d'un nouveau skill
   * Initialise le formulaire vide
   */
  openCreateSkill(): void {
    this.createSkillForm = {
      name: '',
      category: ''
    };

    this.skillError = '';
    this.showCreateSkillModal = true;
  }

  /**
   * Crée un nouveau skill via l'API
   * Ajoute le skill à la liste disponible en cas de succès
   */
  createSkill(): void {
    // Validation : le nom et la catégorie sont obligatoires
    if (!this.createSkillForm.name.trim()) {
      this.skillError = 'Le nom du skill est obligatoire.';
      return;
    }

    if (!this.createSkillForm.category.trim()) {
      this.skillError = 'La catégorie est obligatoire.';
      return;
    }

    this.skillService.createSkill({
      name: this.createSkillForm.name,
      category: this.createSkillForm.category as SkillCategory
    }).subscribe({
      next: (skill) => {
        this.skills = [skill, ...this.skills];
        this.closeModals();
      },
      error: () => {
        this.skillError = 'Impossible de créer le skill.';
      }
    });
  }

  /**
   * Supprime un skill du profil de l'utilisateur via l'API
   * @param userSkill - Le skill utilisateur à supprimer
   */
  deleteUserSkill(userSkill: UserSkill): void {
    this.skillService.deleteUserSkill(userSkill.id).subscribe({
      next: () => {
        this.userSkills = this.userSkills.filter(item => item.id !== userSkill.id);
      },
      error: () => {
        this.skillError = 'Impossible de supprimer ce skill.';
      }
    });
  }

  // ==============================================================
  // HELPERS POUR LE TEMPLATE
  // ==============================================================

  /**
   * Récupère le label formaté d'un statut de projet
   * Utilise le service EnumUtilsService pour la cohérence
   * @param status - Le statut du projet
   * @returns Le label formaté en français
   */
  getProjectStatusLabel(status: string): string {
    return this.enumUtils.getEnumLabel(ProjectStatus, status);
  }

  /**
   * Récupère la classe CSS pour un statut de projet
   * @param status - Le statut du projet
   * @returns La classe CSS correspondante
   */
  getProjectStatusClass(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return 'son';
      case 'DRAFT':
        return 'swarn';
      case 'COMPLETED':
        return 'sinfo';
      case 'ARCHIVED':
        return '';
      default:
        return 'sinfo';
    }
  }

  /**
   * Avancement REEL d'un projet -- calcule cote backend a partir des
   * phases du pipeline IA effectivement validees (voir
   * ProjectSerializer.get_progress), plus une valeur figee deduite du
   * seul statut du projet.
   * @param project - Le projet
   * @returns Le pourcentage d'avancement (0-100)
   */
  getProjectProgress(project: Project): number {
    return project.progress ?? 0;
  }

  /**
   * Récupère le label formaté d'un niveau de skill
   * @param level - Le niveau du skill
   * @returns Le label formaté en français
   */
  getSkillLevelLabel(level: string): string {
    switch (level) {
      case 'BEGINNER':
        return 'Débutant';
      case 'INTERMEDIATE':
        return 'Intermédiaire';
      case 'ADVANCED':
        return 'Avancé';
      case 'EXPERT':
        return 'Expert';
      default:
        return level;
    }
  }

  // ==============================================================
  // GESTION DES MODALS
  // ==============================================================

  /**
   * Ferme tous les modals ouverts
   * Réinitialise les messages d'erreur
   */
  closeModals(): void {
    this.showProfileModal = false;
    this.showProjectModal = false;
    this.showSkillModal = false;
    this.showCreateSkillModal = false;

    // Réinitialiser les erreurs
    this.projectError = '';
    this.skillError = '';
  }

  // ==============================================================
  // DÉCONNEXION
  // ==============================================================

  /**
   * Déconnecte l'utilisateur
   * Supprime les données du localStorage et redirige vers la page d'accueil
   */
  onLogout(): void {
    // Nettoyer le localStorage
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    localStorage.removeItem('user');
    localStorage.removeItem('organization_name');

    // Rediriger vers la page de connexion
    this.router.navigate(['/']);
  }

}