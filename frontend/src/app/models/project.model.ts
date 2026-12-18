import { UserMinimal } from './user.model';
import { Skill } from './skill.model';

/**
 * Project status.
 */
export enum ProjectStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  ARCHIVED = 'ARCHIVED'
}

/**
 * Development methodology.
 */
export enum ProjectMethodology {
  SCRUM = 'SCRUM',
  KANBAN = 'KANBAN',
  SAFE = 'SAFE',
  XP = 'XP',
  HYBRID = 'HYBRID'
}

/**
 * Product type.
 */
export enum ProductType {
  WEB = 'WEB',
  MOBILE = 'MOBILE',
  DESKTOP = 'DESKTOP',
  API = 'API',
  AI = 'AI',
  SAAS = "SAAS",
  OTHER = 'OTHER'
}

/**
 * Project priority.
 */
export enum ProjectPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

/**
 * Project model returned by the backend.
 */
export interface Project {

  id: number;

  organization: number;

  name: string;

  description: string;

  vision: string;

  business_goal: string;

  status: ProjectStatus;

  methodology: ProjectMethodology;

  product_type: ProductType;

  priority: ProjectPriority;

  start_date: string | null;
  epics_count?: number| null;
  progress?: number;

  end_date: string | null;

  owner: UserMinimal;

  members?: UserMinimal[];

  memberships?: ProjectMembership[];

  required_skills?: ProjectRequiredSkill[];

  created_at: string;

  updated_at: string;
}

/**
 * Request used to create a project.
 */
export interface CreateProjectRequest {

  organization: number;

  name: string;

  description: string;

  vision: string;

  business_goal: string;

  status?: ProjectStatus;

  methodology?: ProjectMethodology;

  product_type?: ProductType;

  priority?: ProjectPriority;

  start_date?: string | null;

  end_date?: string | null;

  memberships?: ProjectMembership[];
}

/**
 * Request used to update a project.
 */
export interface UpdateProjectRequest {

  organization?: number;

  name?: string;

  description?: string;

  vision?: string;

  business_goal?: string;

  status?: ProjectStatus;

  methodology?: ProjectMethodology;

  product_type?: ProductType;

  priority?: ProjectPriority;

  start_date?: string | null;

  end_date?: string | null;

  memberships?: ProjectMembership[];
}

export type ProjectMembershipRole =
  'OWNER' | 'ADMIN' | 'PRODUCT_OWNER' | 'DEVELOPER' | 'STAKEHOLDER' | 'VIEWER';

export type ProjectMembershipStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

export interface ProjectMembership {
  id: number;
  user: UserMinimal;
  role: ProjectMembershipRole;
  status: ProjectMembershipStatus;
  invited_by: UserMinimal | null;
  responded_at: string | null;
  joined_at: string;
  // present uniquement sur GET /invitations/pending/ (toutes projets confondus)
  project?: number;
}

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
export type RequiredSkillPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ProjectRequiredSkill {
  id: number;
  skill: Skill;
  min_level: SkillLevel;
  priority: RequiredSkillPriority;
  created_at: string;
}

export interface MatchedSkill {
  skill: string;
  level: SkillLevel;
  years_of_experience: number;
  certified: boolean;
}

export interface MissingSkill {
  skill: string;
  min_level: SkillLevel;
  priority: RequiredSkillPriority;
  candidate_level: SkillLevel | null;
}

export interface MemberSuggestion {
  user: UserMinimal;
  score: number;
  coverage: number;
  matched_skills: MatchedSkill[];
  missing_skills: MissingSkill[];
}
