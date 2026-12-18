/**
 * Service pour la gestion des réunions
 */

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  IMeeting,
  IMeetingRecording,
  IMeetingParticipant,
  IMeetingTranscript,
  IMeetingSummary,
  IMeetingDecision,
  IMeetingAction,
  IMeetingInsight,
  IMeetingRecommendation,
  IMeetingFollowUp,
  IMeetingProcessingRun,
  PaginatedResponse,
  CreateMeetingDTO,
  UpdateMeetingDTO,
  StartRecordingDTO,
  UploadRecordingDTO,
  LaunchProcessingDTO,
  CreateParticipantDTO,
  CreateDecisionDTO,
  CreateActionDTO,
  CreateInsightDTO,
  CreateRecommendationDTO,
  CreateFollowUpDTO,
  ValidateDTO,
  MeetingResponse,
  ProcessingStatusResponse,
  ProcessingLaunchResponse,
  MeetingStatus
} from '../models/meeting.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MeetingService {
  
  private readonly baseUrl = `${environment.apiUrl}/api/meetings/`;

  constructor(private http: HttpClient) {}

  // ============================================================
  // GESTION DES RÉUNIONS
  // ============================================================

  /**
   * Créer une nouvelle réunion
   */
  createMeeting(data: CreateMeetingDTO): Observable<IMeeting> {
    return this.http.post<IMeeting>(this.baseUrl, data);
  }

  /**
   * Récupérer la liste des réunions
   */
 // meeting.service.ts — getMeetings() mis a jour

getMeetings(projectId?: string): Observable<PaginatedResponse<IMeeting>> {
  let params = new HttpParams();
  if (projectId) {
    params = params.set('project', projectId);
  }
  return this.http.get<PaginatedResponse<IMeeting>>(this.baseUrl, { params });
}
  /**
   * Récupérer une réunion en détail
   */
  getMeeting(id: string): Observable<IMeeting> {
    return this.http.get<IMeeting>(`${this.baseUrl}${id}/`);
  }

  /**
   * Mettre à jour une réunion
   */
  updateMeeting(id: string, data: UpdateMeetingDTO): Observable<IMeeting> {
    return this.http.patch<IMeeting>(`${this.baseUrl}${id}/`, data);
  }

  /**
   * Supprimer une réunion
   */
  deleteMeeting(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${id}/`);
  }

  // ============================================================
  // CYCLE DE VIE
  // ============================================================

  /**
   * Démarrer l'enregistrement
   */
  startRecording(id: string, data: StartRecordingDTO = {}): Observable<MeetingResponse> {
    return this.http.post<MeetingResponse>(
      `${this.baseUrl}${id}/start-recording/`,
      data
    );
  }

  /**
   * Uploader le fichier audio
   */
  uploadRecording(id: string, data: UploadRecordingDTO): Observable<MeetingResponse> {
    const formData = new FormData();
    formData.append('audio_file', data.audio_file);
    if (data.file_name) {
      formData.append('file_name', data.file_name);
    }
    if (data.duration_seconds) {
      formData.append('duration_seconds', data.duration_seconds.toString());
    }

    return this.http.post<MeetingResponse>(
      `${this.baseUrl}${id}/upload-recording/`,
      formData
    );
  }

  /**
   * Lancer le traitement IA
   */
  launchProcessing(id: string, data: LaunchProcessingDTO = {}): Observable<ProcessingLaunchResponse> {
    return this.http.post<ProcessingLaunchResponse>(
      `${this.baseUrl}${id}/launch-processing/`,
      data
    );
  }

  /**
   * Vérifier le statut du traitement
   */
  getProcessingStatus(id: string): Observable<ProcessingStatusResponse> {
    return this.http.get<ProcessingStatusResponse>(
      `${this.baseUrl}${id}/processing-status/`
    );
  }

  // ============================================================
  // PARTICIPANTS
  // ============================================================

  /**
   * Récupérer les participants
   */
  getParticipants(meetingId: string): Observable<IMeetingParticipant[]> {
    return this.http.get<IMeetingParticipant[]>(
      `${this.baseUrl}${meetingId}/participants/`
    );
  }

  /**
   * Ajouter un participant
   */
  addParticipant(meetingId: string, data: CreateParticipantDTO): Observable<IMeetingParticipant> {
    return this.http.post<IMeetingParticipant>(
      `${this.baseUrl}${meetingId}/participants/`,
      data
    );
  }

  /**
   * Modifier un participant
   */
  updateParticipant(meetingId: string, participantId: string, data: Partial<CreateParticipantDTO>): Observable<IMeetingParticipant> {
    return this.http.patch<IMeetingParticipant>(
      `${this.baseUrl}${meetingId}/participants/${participantId}/`,
      data
    );
  }

  /**
   * Supprimer un participant
   */
  deleteParticipant(meetingId: string, participantId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}${meetingId}/participants/${participantId}/`
    );
  }

  // ============================================================
  // RÉSULTATS - TRANSCRIPTION
  // ============================================================

  /**
   * Récupérer la transcription
   */
  getTranscript(meetingId: string): Observable<IMeetingTranscript> {
    return this.http.get<IMeetingTranscript>(
      `${this.baseUrl}${meetingId}/transcript/`
    );
  }

  // ============================================================
  // RÉSULTATS - RÉSUMÉ
  // ============================================================

  /**
   * Récupérer le résumé
   */
  getSummary(meetingId: string): Observable<IMeetingSummary> {
    return this.http.get<IMeetingSummary>(
      `${this.baseUrl}${meetingId}/summary/`
    );
  }

  /**
   * Valider le résumé
   */
  validateSummary(meetingId: string, data: ValidateDTO): Observable<IMeetingSummary> {
    return this.http.patch<IMeetingSummary>(
      `${this.baseUrl}${meetingId}/validate-summary/`,
      data
    );
  }

  // ============================================================
  // RÉSULTATS - DÉCISIONS
  // ============================================================

  /**
   * Récupérer les décisions
   */
  getDecisions(meetingId: string): Observable<IMeetingDecision[]> {
    return this.http.get<IMeetingDecision[]>(
      `${this.baseUrl}${meetingId}/decisions/`
    );
  }

  /**
   * Ajouter une décision
   */
  addDecision(meetingId: string, data: CreateDecisionDTO): Observable<IMeetingDecision> {
    return this.http.post<IMeetingDecision>(
      `${this.baseUrl}${meetingId}/decisions/`,
      data
    );
  }

  /**
   * Modifier une décision
   */
  updateDecision(meetingId: string, decisionId: string, data: Partial<CreateDecisionDTO>): Observable<IMeetingDecision> {
    return this.http.patch<IMeetingDecision>(
      `${this.baseUrl}${meetingId}/decisions/${decisionId}/`,
      data
    );
  }

  /**
   * Supprimer une décision
   */
  deleteDecision(meetingId: string, decisionId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}${meetingId}/decisions/${decisionId}/`
    );
  }

  /**
   * Valider une décision
   */
  validateDecision(meetingId: string, decisionId: string, data: ValidateDTO): Observable<IMeetingDecision> {
    return this.http.patch<IMeetingDecision>(
      `${this.baseUrl}${meetingId}/validate-decision/${decisionId}/`,
      data
    );
  }

  // ============================================================
  // RÉSULTATS - ACTIONS
  // ============================================================

  /**
   * Récupérer les actions
   */
  getActions(meetingId: string, status?: string): Observable<IMeetingAction[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<IMeetingAction[]>(
      `${this.baseUrl}${meetingId}/actions/`,
      { params }
    );
  }

  /**
   * Ajouter une action
   */
  addAction(meetingId: string, data: CreateActionDTO): Observable<IMeetingAction> {
    return this.http.post<IMeetingAction>(
      `${this.baseUrl}${meetingId}/actions/`,
      data
    );
  }

  /**
   * Modifier une action
   */
  updateAction(meetingId: string, actionId: string, data: Partial<CreateActionDTO>): Observable<IMeetingAction> {
    return this.http.patch<IMeetingAction>(
      `${this.baseUrl}${meetingId}/actions/${actionId}/`,
      data
    );
  }

  /**
   * Supprimer une action
   */
  deleteAction(meetingId: string, actionId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}${meetingId}/actions/${actionId}/`
    );
  }

  /**
   * Valider une action
   */
  validateAction(meetingId: string, actionId: string, data: ValidateDTO): Observable<IMeetingAction> {
    return this.http.patch<IMeetingAction>(
      `${this.baseUrl}${meetingId}/validate-action/${actionId}/`,
      data
    );
  }

  // ============================================================
  // RÉSULTATS - INSIGHTS
  // ============================================================

  /**
   * Récupérer les insights
   */
  getInsights(meetingId: string, category?: string): Observable<IMeetingInsight[]> {
    let params = new HttpParams();
    if (category) {
      params = params.set('category', category);
    }
    return this.http.get<IMeetingInsight[]>(
      `${this.baseUrl}${meetingId}/insights/`,
      { params }
    );
  }

  /**
   * Ajouter un insight
   */
  addInsight(meetingId: string, data: CreateInsightDTO): Observable<IMeetingInsight> {
    return this.http.post<IMeetingInsight>(
      `${this.baseUrl}${meetingId}/insights/`,
      data
    );
  }

  /**
   * Modifier un insight
   */
  updateInsight(meetingId: string, insightId: string, data: Partial<CreateInsightDTO>): Observable<IMeetingInsight> {
    return this.http.patch<IMeetingInsight>(
      `${this.baseUrl}${meetingId}/insights/${insightId}/`,
      data
    );
  }

  /**
   * Supprimer un insight
   */
  deleteInsight(meetingId: string, insightId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}${meetingId}/insights/${insightId}/`
    );
  }

  /**
   * Valider un insight
   */
  validateInsight(meetingId: string, insightId: string, data: ValidateDTO): Observable<IMeetingInsight> {
    return this.http.patch<IMeetingInsight>(
      `${this.baseUrl}${meetingId}/validate-insight/${insightId}/`,
      data
    );
  }

  // ============================================================
  // RÉSULTATS - RECOMMANDATIONS
  // ============================================================

  /**
   * Récupérer les recommandations
   */
  getRecommendations(
    meetingId: string,
    category?: string,
    priority?: string
  ): Observable<IMeetingRecommendation[]> {
    let params = new HttpParams();
    if (category) {
      params = params.set('category', category);
    }
    if (priority) {
      params = params.set('priority', priority);
    }
    return this.http.get<IMeetingRecommendation[]>(
      `${this.baseUrl}${meetingId}/recommendations/`,
      { params }
    );
  }

  /**
   * Ajouter une recommandation
   */
  addRecommendation(meetingId: string, data: CreateRecommendationDTO): Observable<IMeetingRecommendation> {
    return this.http.post<IMeetingRecommendation>(
      `${this.baseUrl}${meetingId}/recommendations/`,
      data
    );
  }

  /**
   * Modifier une recommandation
   */
  updateRecommendation(
    meetingId: string,
    recommendationId: string,
    data: Partial<CreateRecommendationDTO>
  ): Observable<IMeetingRecommendation> {
    return this.http.patch<IMeetingRecommendation>(
      `${this.baseUrl}${meetingId}/recommendations/${recommendationId}/`,
      data
    );
  }

  /**
   * Supprimer une recommandation
   */
  deleteRecommendation(meetingId: string, recommendationId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}${meetingId}/recommendations/${recommendationId}/`
    );
  }

  /**
   * Valider une recommandation
   */
  validateRecommendation(
    meetingId: string,
    recommendationId: string,
    data: ValidateDTO
  ): Observable<IMeetingRecommendation> {
    return this.http.patch<IMeetingRecommendation>(
      `${this.baseUrl}${meetingId}/validate-recommendation/${recommendationId}/`,
      data
    );
  }

  // ============================================================
  // RÉSULTATS - FOLLOW-UP
  // ============================================================

  /**
   * Récupérer le follow-up
   */
  getFollowUp(meetingId: string): Observable<IMeetingFollowUp> {
    return this.http.get<IMeetingFollowUp>(
      `${this.baseUrl}${meetingId}/follow-up/`
    );
  }

  /**
   * Créer ou mettre à jour le follow-up
   */
  createFollowUp(meetingId: string, data: CreateFollowUpDTO): Observable<IMeetingFollowUp> {
    return this.http.post<IMeetingFollowUp>(
      `${this.baseUrl}${meetingId}/follow-up/`,
      data
    );
  }

  // ============================================================
  // UTILITAIRES - AVEC TOUS LES STATUTS
  // ============================================================

  /**
   * Obtenir le libellé d'un type de réunion
   */
  getMeetingTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      'DISCOVERY': 'Discovery Workshop',
      'CUSTOMER_INTERVIEW': 'Customer Interview',
      'SPRINT_PLANNING': 'Sprint Planning',
      'SPRINT_REVIEW': 'Sprint Review',
      'SPRINT_RETRO': 'Sprint Retrospective',
      'BACKLOG_REFINEMENT': 'Backlog Refinement',
      'DAILY_SCRUM': 'Daily Scrum',
      'STAKEHOLDER': 'Stakeholder Meeting',
      'RISK_REVIEW': 'Risk Review',
      'ROADMAP_REVIEW': 'Roadmap Review',
      'OTHER': 'Other'
    };
    return labels[type] || type;
  }

  /**
   * Obtenir le libellé d'un statut de réunion
   */
  getMeetingStatusLabel(status: MeetingStatus): string {
    const labels: Record<MeetingStatus, string> = {
      [MeetingStatus.CREATED]: 'Créée',
      [MeetingStatus.RECORDING]: 'En enregistrement',
      [MeetingStatus.RECORDED]: 'Enregistrée',
      [MeetingStatus.TRANSCRIBING]: 'Transcription...',
      [MeetingStatus.TRANSCRIBED]: 'Transcrite',
      [MeetingStatus.ANALYZING]: 'Analyse...',
      [MeetingStatus.ANALYZED]: 'Analysée',
      [MeetingStatus.SAVED]: 'Sauvegardée',
      [MeetingStatus.COMPLETED]: 'Terminée',
      [MeetingStatus.FAILED]: 'Échec',
      [MeetingStatus.CANCELLED]: 'Annulée',
      [MeetingStatus.ARCHIVED]: 'Archivée'
    };
    return labels[status] || status;
  }

  /**
   * Obtenir la couleur d'un statut de réunion
   */
  getMeetingStatusColor(status: MeetingStatus): string {
    const colors: Record<MeetingStatus, string> = {
      [MeetingStatus.CREATED]: 'secondary',
      [MeetingStatus.RECORDING]: 'warning',
      [MeetingStatus.RECORDED]: 'info',
      [MeetingStatus.TRANSCRIBING]: 'primary',
      [MeetingStatus.TRANSCRIBED]: 'primary',
      [MeetingStatus.ANALYZING]: 'primary',
      [MeetingStatus.ANALYZED]: 'success',
      [MeetingStatus.SAVED]: 'success',
      [MeetingStatus.COMPLETED]: 'success',
      [MeetingStatus.FAILED]: 'danger',
      [MeetingStatus.CANCELLED]: 'secondary',
      [MeetingStatus.ARCHIVED]: 'dark'
    };
    return colors[status] || 'secondary';
  }

  /**
   * Obtenir la couleur d'une priorité d'action
   */
  getActionPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
      '1_LOW': 'success',
      '2_MEDIUM': 'info',
      '3_HIGH': 'warning',
      '4_CRITICAL': 'danger'
    };
    return colors[priority] || 'secondary';
  }

  /**
   * Obtenir la couleur d'un statut d'action
   */
  getActionStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'PENDING': 'warning',
      'IN_PROGRESS': 'primary',
      'COMPLETED': 'success',
      'BLOCKED': 'danger',
      'CANCELLED': 'secondary'
    };
    return colors[status] || 'secondary';
  }

  /**
   * Formater la durée en minutes:secondes
   */
  formatDuration(seconds: number | null): string {
    if (!seconds) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Formater la taille du fichier
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}