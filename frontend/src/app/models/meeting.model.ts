/**
 * meeting.model.ts
 * Version corrigée (structure unifiée)
 */

export enum MeetingType {
  DISCOVERY = 'DISCOVERY',
  CUSTOMER_INTERVIEW = 'CUSTOMER_INTERVIEW',
  SPRINT_PLANNING = 'SPRINT_PLANNING',
  SPRINT_REVIEW = 'SPRINT_REVIEW',
  SPRINT_RETRO = 'SPRINT_RETRO',
  BACKLOG_REFINEMENT = 'BACKLOG_REFINEMENT',
  DAILY_SCRUM = 'DAILY_SCRUM',
  STAKEHOLDER = 'STAKEHOLDER',
  RISK_REVIEW = 'RISK_REVIEW',
  ROADMAP_REVIEW = 'ROADMAP_REVIEW',
  OTHER = 'OTHER'
}

export enum MeetingStatus {
  CREATED='CREATED',
  RECORDING='RECORDING',
  RECORDED='RECORDED',
  TRANSCRIBING='TRANSCRIBING',
  TRANSCRIBED='TRANSCRIBED',
  ANALYZING='ANALYZING',
  ANALYZED='ANALYZED',
  SAVED='SAVED',
  COMPLETED='COMPLETED',
  FAILED='FAILED',
  CANCELLED='CANCELLED',
  ARCHIVED='ARCHIVED'
}

export enum ParticipantRole {
  OWNER='OWNER',
  FACILITATOR='FACILITATOR',
  SCRIBE='SCRIBE',
  ATTENDEE='ATTENDEE',
  STAKEHOLDER='STAKEHOLDER',
  GUEST='GUEST'
}

export enum ActionStatus {
  PENDING='PENDING',
  IN_PROGRESS='IN_PROGRESS',
  COMPLETED='COMPLETED',
  BLOCKED='BLOCKED',
  CANCELLED='CANCELLED'
}

export enum ActionPriority {
  LOW='1_LOW',
  MEDIUM='2_MEDIUM',
  HIGH='3_HIGH',
  CRITICAL='4_CRITICAL'
}

export enum ProcessingStatus {
  PENDING='PENDING',
  RUNNING='RUNNING',
  COMPLETED='COMPLETED',
  FAILED='FAILED'
}

export enum InsightCategory {
  REQUIREMENT='REQUIREMENT',
  RISK='RISK',
  BLOCKER='BLOCKER',
  OPPORTUNITY='OPPORTUNITY',
  DEPENDENCY='DEPENDENCY',
  SCOPE='SCOPE',
  STAKEHOLDER='STAKEHOLDER',
  FEEDBACK='FEEDBACK'
}

export enum RecommendationCategory {
  BACKLOG='BACKLOG',
  STAKEHOLDER='STAKEHOLDER',
  DISCOVERY='DISCOVERY',
  DELIVERY='DELIVERY',
  RISK='RISK',
  DOCUMENTATION='DOCUMENTATION',
  PROCESS='PROCESS',
  TECHNOLOGY='TECHNOLOGY'
}

export enum RecommendationPriority {
  LOW='1_LOW',
  MEDIUM='2_MEDIUM',
  HIGH='3_HIGH',
  CRITICAL='4_CRITICAL'
}

export type JsonObject = Record<string, unknown>;

export interface ITranscriptSegment {
  start:number;
  end:number;
  text:string;
}

export interface ISpeakerSegment {
  speaker:string;
  text:string;
}

export interface IMeetingRecording{
  id:string;
  meeting:string;
  original_file:string;
  normalized_file:string;
  file_name:string;
  file_size_bytes:number;
  content_type:string;
  duration_seconds:number|null;
  checksum_sha256?:string;
  is_normalized?:boolean;
  normalized_at?:string|null;
  uploaded_at:string;
  created_at:string;
  updated_at:string;
}

export interface IMeetingParticipant{
  id:string;
  meeting:string;
  display_name:string;
  email:string;
  role:ParticipantRole;
  role_display?:string;
  is_external:boolean;
  joined_at?:string|null;
  left_at?:string|null;
  speaking_time_seconds?:number|null;
  ai_detected?:boolean;
  detection_confidence?:number|null;
  created_at:string;
  updated_at:string;
}

export interface IMeetingTranscript{
  id:string;
  meeting:string;
  raw_text:string;
  cleaned_text:string;
  language:string;
  segments:ITranscriptSegment[];
  speaker_segments:ISpeakerSegment[];
  word_count:number;
  confidence:number;
  is_verified:boolean;
  verified_by:string|null;
  verified_by_name:string|null;
  verified_at:string|null;
  processing_time_seconds:number|null;
  model_used:string;
  metadata:JsonObject;
  created_at:string;
  updated_at:string;
}

export interface IMeetingSummary{
  id:string;
  meeting:string;
  executive_summary:string;
  key_points:string[];
  risks:string[];
  open_questions:string[];
  confidence:number;
  is_validated:boolean;
  validated_by:string|null;
  validated_by_name:string|null;
  validated_at:string|null;
  validation_comment:string;
  prompt_version:string;
  llm_model_used:string;
  token_count:number|null;
  created_at:string;
  updated_at:string;
}

export interface IMeetingDecision{
  id:string; meeting:string; text:string; context:string; made_by:string;
  rationale:string; confidence:number; is_validated:boolean;
  validated_by:string|null; validated_by_name:string|null;
  validated_at:string|null; order:number; created_at:string; updated_at:string;
}

export interface IMeetingAction{
  id:string; meeting:string; title:string; description:string;
  assignee_name:string; due_date:string|null;
  priority:ActionPriority; priority_display?:string;
  status:ActionStatus; status_display?:string;
  confidence:number; is_validated:boolean;
  validated_by:string|null; validated_by_name:string|null;
  validated_at:string|null; completed_at:string|null;
  created_at:string; updated_at:string;
}

export interface IMeetingInsight{
  id:string; meeting:string; category:InsightCategory;
  category_display?:string; title:string; description:string;
  evidence:string; confidence:number;
  is_validated:boolean; validated_by:string|null;
  validated_by_name:string|null; validated_at:string|null;
  created_at:string; updated_at:string;
}

export interface IMeetingRecommendation{
  id:string; meeting:string;
  category:RecommendationCategory;
  category_display?:string;
  priority:RecommendationPriority;
  priority_display?:string;
  title:string; description:string; impact:string;
  confidence:number; is_validated:boolean;
  validated_by:string|null; validated_by_name:string|null;
  validated_at:string|null;
  created_at:string; updated_at:string;
}

export interface IMeetingFollowUp{
  id:string;
  meeting:string;
  subject:string;
  body:string;
  recipients:string[];
  metadata:JsonObject;
  created_at:string;
  updated_at:string;
}

export interface IMeetingProcessingRun{
  id:string;
  meeting:string;
  celery_task_id:string;
  status:ProcessingStatus;
  started_at:string|null;
  finished_at:string|null;
  error_code:string;
  error_message:string;
  error_traceback?:string;
  metadata:JsonObject;
  created_at:string;
  updated_at:string;
}

export interface IMeetingBase{
  id:string;
  project:string;
  project_name?:string;
  owner:string;
  owner_name?:string;
  title:string;
  meeting_type:MeetingType;
  status:MeetingStatus;
  scheduled_at:string|null;
  started_at:string|null;
  ended_at:string|null;
  duration_seconds?:number;
  description?:string;
  objectives?:string;
  agenda?:string[];
  participant_count?:number;
  has_recording?:boolean;
  prompt_version?:string;
  llm_model_used?:string;
  created_at:string;
  updated_at:string;
}

export interface IMeeting extends IMeetingBase{
  recording?:IMeetingRecording;
  transcript?:IMeetingTranscript;
  summary?:IMeetingSummary;
  participants?:IMeetingParticipant[];
  decisions?:IMeetingDecision[];
  actions?:IMeetingAction[];
  insights?:IMeetingInsight[];
  recommendations?:IMeetingRecommendation[];
  follow_up?:IMeetingFollowUp;
  processing_runs?:IMeetingProcessingRun[];
}

export interface CreateMeetingDTO{
  project:string;
  title:string;
  meeting_type:MeetingType;
  scheduled_at?:string|null;
  description?:string;
  objectives?:string;
}

export interface UpdateMeetingDTO extends Partial<CreateMeetingDTO>{
  agenda?:string[];
}

export interface StartRecordingDTO{scheduled_at?:string|null;}
export interface UploadRecordingDTO{audio_file:File;file_name?:string;duration_seconds?:number;}
export interface LaunchProcessingDTO{force?:boolean;}
export interface CreateParticipantDTO{display_name:string;email?:string;role:ParticipantRole;is_external?:boolean;}
export interface CreateDecisionDTO{text:string;context?:string;made_by?:string;rationale?:string;confidence?:number;order?:number;}
export interface CreateActionDTO{title:string;description:string;assignee_name?:string;due_date?:string|null;priority:ActionPriority;status?:ActionStatus;confidence?:number;}
export interface CreateInsightDTO{category:InsightCategory;title:string;description:string;evidence?:string;confidence?:number;}
export interface CreateRecommendationDTO{category:RecommendationCategory;priority:RecommendationPriority;title:string;description:string;impact?:string;confidence?:number;}
export interface CreateFollowUpDTO{subject:string;body:string;recipients?:string[];metadata?:JsonObject;}
export interface ValidateDTO{is_validated:boolean;validation_comment?:string;}

export interface MeetingResponse{meeting:IMeeting;message?:string;}

export interface ProcessingStatusResponse{
 meeting_id:string;
 meeting_status:MeetingStatus;
 processing_status:string;
 processing_run?:IMeetingProcessingRun;
 message?:string;
}

export interface ProcessingLaunchResponse{
 message:string;
 processing_run:IMeetingProcessingRun;
 status_url:string;
}

export interface PaginatedResponse<T>{
 count:number;
 next:string|null;
 previous:string|null;
 results:T[];
}
