export type UserStoryStatus = 'DRAFT' | 'READY' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE';
export type UserStoryPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IUserStory {
  id: number;
  epic: number;
  epic_title: string;
  title: string;
  description: string;
  as_a: string;
  i_want: string;
  so_that: string;
  status: UserStoryStatus;
  priority: UserStoryPriority;
  story_points: number;
  business_value: number;
  order: number;
  assignee: { id: number; email: string; username: string; full_name: string; avatar?: string } | null;
  acceptance_criteria_count: number;
  dependencies_count: number;
  created_at: string;
  updated_at: string;
}

export type AcceptanceCriterionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IAcceptanceCriterion {
  id: number;
  user_story: number;
  description: string;
  status: AcceptanceCriterionStatus;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface IStoryDependency {
  id: number;
  source_story: number;
  target_story: number;
  dependency_type: string;
  description: string;
}

export interface IUserStoryDetail extends IUserStory {
  acceptance_criteria: IAcceptanceCriterion[];
  outgoing_dependencies: IStoryDependency[];
  incoming_dependencies: IStoryDependency[];
}

export type UatScenarioStatus = 'PENDING' | 'PASSED' | 'FAILED';

export interface IUatScenario {
  id: number;
  user_story: number;
  story_title: string;
  scenario: string;
  steps: string[];
  expected_result: string;
  status: UatScenarioStatus;
  tested_by: number | null;
  tested_by_name: string | null;
  tested_at: string | null;
  created_at: string;
  updated_at: string;
}
