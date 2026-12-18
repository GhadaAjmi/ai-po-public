/**
 * REUNION DETAILS COMPONENT
 */

import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MeetingService } from '../../../services/meeting.service';
import { NotificationService } from '../../../services/notification.service';
import {
  IMeeting,
  IMeetingTranscript,
  IMeetingSummary,
  IMeetingDecision,
  IMeetingAction,
  IMeetingInsight,
  IMeetingRecommendation,
  IMeetingParticipant,
  MeetingStatus,
} from '../../../models/meeting.model';

@Component({
  selector: 'app-reunion-details',
  templateUrl: './reunion-details.component.html',
  standalone: false,
  styleUrls: ['./reunion-details.component.css', '../reunion/reunion.component.css' ]
})
export class ReunionDetailsComponent implements OnInit, OnDestroy {

  public readonly MeetingStatus = MeetingStatus;

  meeting: IMeeting | null = null;
  transcript: IMeetingTranscript | null = null;
  summary: IMeetingSummary | null = null;
  decisions: IMeetingDecision[] = [];
  actions: IMeetingAction[] = [];
  insights: IMeetingInsight[] = [];
  recommendations: IMeetingRecommendation[] = [];
  participants: IMeetingParticipant[] = [];

  loading = true;
  notFound = false;

  private readonly PROCESSING_STATUSES: MeetingStatus[] = [
    MeetingStatus.TRANSCRIBING, MeetingStatus.TRANSCRIBED,
    MeetingStatus.ANALYZING, MeetingStatus.ANALYZED, MeetingStatus.SAVED
  ];

  private pollInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public meetingService: MeetingService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    const meetingId = this.route.snapshot.paramMap.get('id') ?? this.route.snapshot.paramMap.get('meetingId');
    if (!meetingId) {
      this.notFound = true;
      this.loading = false;
      return;
    }
    this.loadAll(meetingId);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  private loadAll(meetingId: string): void {
    this.loading = true;

    this.meetingService.getMeeting(meetingId).subscribe({
      next: (meeting) => {
        this.meeting = meeting;
        this.loadRelatedData(meetingId);

        if (this.PROCESSING_STATUSES.includes(meeting.status)) {
          this.startAutoRefresh(meetingId);
        }
      },
      error: () => {
        this.notFound = true;
        this.loading = false;
      }
    });
  }

  /**
   * CORRECTIF : catchError() (rxjs/operators) retourne un Observable via
   * of(...), compatible avec .pipe() — contrairement a une fonction qui
   * retournerait une Promise, qui n'est pas un OperatorFunction valide.
   * Chaque requete individuelle peut echouer (ex: 404 sur /summary/ si
   * la reunion n'a pas encore ete analysee) sans faire echouer tout le
   * forkJoin.
   */
  private loadRelatedData(meetingId: string): void {
    forkJoin({
      transcript: this.meetingService.getTranscript(meetingId).pipe(
        catchError(() => of(null))
      ),
      summary: this.meetingService.getSummary(meetingId).pipe(
        catchError(() => of(null))
      ),
      decisions: this.meetingService.getDecisions(meetingId).pipe(
        catchError(() => of([] as IMeetingDecision[]))
      ),
      actions: this.meetingService.getActions(meetingId).pipe(
        catchError(() => of([] as IMeetingAction[]))
      ),
      insights: this.meetingService.getInsights(meetingId).pipe(
        catchError(() => of([] as IMeetingInsight[]))
      ),
      recommendations: this.meetingService.getRecommendations(meetingId).pipe(
        catchError(() => of([] as IMeetingRecommendation[]))
      ),
      participants: this.meetingService.getParticipants(meetingId).pipe(
        catchError(() => of([] as IMeetingParticipant[]))
      ),
    }).subscribe((result) => {
      this.transcript = result.transcript;
      this.summary = result.summary;
      this.decisions = result.decisions;
      this.actions = result.actions;
      this.insights = result.insights;
      this.recommendations = result.recommendations;
      this.participants = result.participants;
      this.loading = false;
    });
  }

  private startAutoRefresh(meetingId: string): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    this.pollInterval = setInterval(() => {
      this.meetingService.getProcessingStatus(meetingId).subscribe(status => {
        const done = status.meeting_status === MeetingStatus.COMPLETED || status.meeting_status === MeetingStatus.FAILED;
        if (done && this.pollInterval) {
          clearInterval(this.pollInterval);
          this.pollInterval = null;
        }
        this.loadAll(meetingId);
      });
    }, 4000);
  }

  goBack(): void {
    this.router.navigate(['..'], { relativeTo: this.route });
  }

  launchProcessing(): void {
    if (!this.meeting) return;
    this.meetingService.launchProcessing(this.meeting.id, { force: true }).subscribe({
      next: () => {
        this.notificationService.success('Le traitement IA a été relancé.', 'Traitement relancé');
        this.startAutoRefresh(this.meeting!.id);
      },
      error: () => this.notificationService.error('Impossible de relancer le traitement.')
    });
  }

  getMeetingStatusLabel(status: MeetingStatus): string { return this.meetingService.getMeetingStatusLabel(status); }
  getMeetingTypeLabel(type: string): string { return this.meetingService.getMeetingTypeLabel(type); }
  getMeetingStatusColor(status: MeetingStatus): string { return this.meetingService.getMeetingStatusColor(status); }
}