export enum PipelinePhase {
  DISCOVERY = 'DISCOVERY',
  REQUIREMENTS = 'REQUIREMENTS',
  BACKLOG = 'BACKLOG',
  DELIVERY = 'DELIVERY',
  MONITORING = 'MONITORING'
}

export enum PipelineStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  VALIDATED = 'VALIDATED'
}

export interface OpportunityDraft {
  title: string;
  description: string;
  estimated_impact: 'low' | 'medium' | 'high';
  evidence_sources: string[];
}

export interface PersonaDraft {
  name: string;
  actions: string[];
}

export interface ProductVisionDraft {
  name: string;
  tagline: string;
  problem: string;
  solution: string;
  business_value: string[];
  personas: PersonaDraft[];
}

export interface BusinessRequirementDraft {
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface RequirementUserStoryDraft {
  requirement_title: string;
  title: string;
  as_a: string;
  i_want: string;
  so_that: string;
  description: string;
}

export interface AcceptanceCriterionDraft {
  story_title: string;
  description: string;
}

export interface NfrCategoryDraft {
  category: string;
  items: string[];
}

export interface RiskDraft {
  title: string;
  impact: 'Low' | 'Medium' | 'High';
  probability: 'Low' | 'Medium' | 'High';
  mitigation: string;
}

export interface BusinessValueScoreDraft {
  story_title: string;
  business_value: number;
  rationale: string;
}

export interface PrioritizedStoryDraft {
  story_title: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  order: number;
  rationale: string;
}

export interface DependencyDraft {
  source_title: string;
  target_title: string;
  dependency_type: 'BLOCKS' | 'DEPENDS_ON' | 'RELATES_TO';
  description: string;
}

export interface RoadmapMilestoneDraft {
  title: string;
  description: string;
  target_order: number;
  story_titles: string[];
}

export interface VocOpportunityDraft {
  pain: string;
  desired_outcome: string;
  evidence_excerpt: string;
}

export interface MarketTrendDraft {
  trend: string;
  confidence: number;
  source_type: 'WEB' | 'DOCUMENT';
  source_reference: string;
}

export interface MarketCompetitorDraft {
  name: string;
  positioning: 'direct' | 'indirect' | 'substitute';
  target_segment: string;
  pricing_model: string;
  strengths: string[];
  weaknesses: string[];
  notes: string;
}

export interface DiscoveryOutput {
  opportunities: OpportunityDraft[];
  voc_opportunities: VocOpportunityDraft[];
  market_trends: MarketTrendDraft[];
  market_competitors: MarketCompetitorDraft[];
  intake_sources: string[];
}

export interface RequirementsOutput {
  product_vision: ProductVisionDraft;
  business_requirements: BusinessRequirementDraft[];
  user_stories: RequirementUserStoryDraft[];
  acceptance_criteria: AcceptanceCriterionDraft[];
  non_functional_requirements: NfrCategoryDraft[];
  risks: RiskDraft[];
  intake_sources: string[];
}

export interface BacklogOutput {
  business_value_scores: BusinessValueScoreDraft[];
  dependencies: DependencyDraft[];
  prioritized_backlog: PrioritizedStoryDraft[];
  roadmap_milestones: RoadmapMilestoneDraft[];
  intake_sources: string[];
}

export interface SprintStoryDraft {
  story_title: string;
  story_points: number;
  estimated_days: number;
}

export interface SprintDraft {
  name: string;
  goal: string;
  order: number;
  duration_days: number;
  stories: SprintStoryDraft[];
}

export interface TaskAssignmentDraft {
  story_title: string;
  suggested_assignee: string;
  rationale: string;
}

export interface UatScenarioDraft {
  story_title: string;
  scenario: string;
  steps: string[];
  expected_result: string;
}

export interface DeliveryOutput {
  sprints: SprintDraft[];
  task_assignments: TaskAssignmentDraft[];
  uat_scenarios: UatScenarioDraft[];
  intake_sources: string[];
}

export interface SprintMetric {
  name: string;
  planned_points: number;
  completed_points: number;
}

export interface RealMetrics {
  total_stories: number;
  done_stories: number;
  completion_rate_pct: number;
  total_points: number;
  completed_points: number;
  sprints: SprintMetric[];
  average_velocity: number;
}

export interface KpiDraft {
  name: string;
  value: string;
  trend: string;
}

export interface MonitoringRiskDraft {
  title: string;
  category: string;
  impact: 'Low' | 'Medium' | 'High';
  probability: 'Low' | 'Medium' | 'High';
  mitigation: string;
}

export interface FeedbackInsight {
  meeting_title: string;
  title: string;
  description: string;
}

export interface ReviewRetroMeeting {
  meeting_title: string;
  meeting_type: string;
  summary: string;
}

export interface RealFeedback {
  feedback_insights: FeedbackInsight[];
  review_retro_meetings: ReviewRetroMeeting[];
}

export interface MonitoringOutput {
  real_metrics: RealMetrics;
  real_feedback: RealFeedback;
  kpis: KpiDraft[];
  adoption_rate_estimate: string;
  adoption_blockers: string[];
  adoption_recommendations: string[];
  risks: MonitoringRiskDraft[];
  intake_sources: string[];
}

export interface PhaseLaunchInput {
  prompt?: string;
  documents?: number[];
  meetings?: string[];
}

export interface PipelineRun {
  id: number;
  project: number;
  phase: PipelinePhase;
  status: PipelineStatus;
  output: DiscoveryOutput | RequirementsOutput | BacklogOutput | DeliveryOutput | MonitoringOutput | null;
  error: string;
  created_at: string;
  updated_at: string;
  validated_at: string | null;
}
