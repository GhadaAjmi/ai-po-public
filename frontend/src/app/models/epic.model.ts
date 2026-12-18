export type BacklogPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type EpicStatus = 'DRAFT' | 'READY' | 'IN_PROGRESS' | 'DONE' | 'ARCHIVED';

export interface IEpic {
  id: number;
  project: number;
  project_name: string;
  title: string;
  description: string;
  status: EpicStatus;
  priority: BacklogPriority;
  business_value: number;
  order: number;
  features_count: number;
  stories_count: number;
  stories_done_count: number;
  created_at: string;
  updated_at: string;
}

