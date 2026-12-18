// ── ENUMS ───────────────────────────────────────────────
export type SectionId =
  | 'overview'
  | 'projects'
  | 'agents'
  | 'profile'
  | 'chat'
  | 'analytics'
  | 'backlog'
  | 'memory'
  | 'meetings'
  | 'settings';

export type AgentStatus = 'on' | 'idle' | 'off';
export type ProjectStatus = 'active' | 'idle' | 'new';

// ── USER ────────────────────────────────────────────────
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  avatarInitials: string;
  memberSince: string;
}

// ── PROJECT ─────────────────────────────────────────────
export interface Project {
  id: string;
  name: string;
  description: string;
  icon: string;
  iconColor: string;
  iconBg: string;
  iconBorderColor: string;
  status: ProjectStatus;
  statusLabel: string;
  agentCount: number;
  userStoryCount: number;
  epicCount: number;
  featureCount: number;
  progress: number;           // 0–100
  updatedAt: string;
  agents: ProjectAgent[];
  sprintProgress: SprintProgress[];
}

export interface ProjectAgent {
  name: string;
  status: AgentStatus;
}

export interface SprintProgress {
  label: string;
  value: number;
  color: string;
}

// ── AGENT ───────────────────────────────────────────────
export interface Agent {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  iconColor: string;
  iconBg: string;
  iconBorder: string;
  status: AgentStatus;
  stats: AgentStat[];
}

export interface AgentStat {
  value: string;
  label: string;
  color: string;
}

// ── ACTIVITY ────────────────────────────────────────────
export interface ActivityItem {
  id: string;
  text: string;
  color: string;
  time: string;
}

// ── CHAT ────────────────────────────────────────────────
export interface ChatMessage {
  id: string;
  role: 'ai' | 'user';
  text: string;
  time: string;
}

// ── KPI ─────────────────────────────────────────────────
export interface KpiCard {
  icon: string;
  iconBg: string;
  iconColor: string;
  delta: string;
  deltaWarn?: boolean;
  value: string;
  valueColor: string;
  label: string;
}

// ── PREFERENCE ──────────────────────────────────────────
export interface Preference {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

// ── NAV ITEM ────────────────────────────────────────────
export interface NavItem {
  id: SectionId;
  label: string;
  icon: string;
  badge?: string | number;
}
