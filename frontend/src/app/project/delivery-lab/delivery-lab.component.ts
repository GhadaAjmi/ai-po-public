import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IDocument, DocumentStatus } from '../../models/document.model';
import { IMeeting, MeetingStatus } from '../../models/meeting.model';
import {
  DeliveryOutput,
  PipelinePhase,
  PipelineRun,
  PipelineStatus
} from '../../models/pipeline.model';
import { DocumentService } from '../../services/document.service';
import { MeetingService } from '../../services/meeting.service';
import { PipelineService } from '../../services/pipeline.service';
import { NotificationService } from '../../services/notification.service';
import { currentUserCanManageProjects } from '../../models/user.model';

@Component({
  selector: 'app-delivery-lab',
  standalone: false,
  templateUrl: './delivery-lab.component.html',
  styleUrls: ['./delivery-lab.component.css']
})
export class DeliveryLabComponent implements OnInit {
  activeSection = 'delivery-lab';

  readonly PipelineStatus = PipelineStatus;

  currentProjectId = 0;
  backlogValidated = false;

  promptText = '';

  documents: IDocument[] = [];
  selectedDocumentIds = new Set<number>();
  uploading = false;

  meetings: IMeeting[] = [];
  selectedMeetingIds = new Set<string>();

  currentRun: PipelineRun | null = null;
  launching = false;
  validating = false;
  readonly canManage = currentUserCanManageProjects();

  constructor(
    private route: ActivatedRoute,
    private documentService: DocumentService,
    private meetingService: MeetingService,
    private pipelineService: PipelineService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    if (!this.currentProjectId) return;

    this.documentService.getDocuments(this.currentProjectId).subscribe({
      next: (res) => this.documents = (res.results ?? []).filter(d => d.status === DocumentStatus.INDEXED)
    });

    this.meetingService.getMeetings(String(this.currentProjectId)).subscribe({
      next: (res) => this.meetings = (res.results ?? []).filter(m => m.status === MeetingStatus.COMPLETED)
    });

    this.pipelineService.listForProject(this.currentProjectId).subscribe({
      next: (runs) => {
        this.currentRun = runs.find(r => r.phase === PipelinePhase.DELIVERY) ?? null;
        this.backlogValidated = runs.some(
          r => r.phase === PipelinePhase.BACKLOG && r.status === PipelineStatus.VALIDATED
        );
      }
    });
  }

  private resolveProjectId(): number {
    let currentRoute: ActivatedRoute | null = this.route;
    while (currentRoute) {
      const id = currentRoute.snapshot.paramMap.get('id');
      if (id) return Number(id);
      currentRoute = currentRoute.parent;
    }
    return 0;
  }

  toggleDocument(id: number): void {
    if (this.selectedDocumentIds.has(id)) {
      this.selectedDocumentIds.delete(id);
    } else {
      this.selectedDocumentIds.add(id);
    }
  }

  toggleMeeting(id: string): void {
    if (this.selectedMeetingIds.has(id)) {
      this.selectedMeetingIds.delete(id);
    } else {
      this.selectedMeetingIds.add(id);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.uploading = true;

    this.documentService.uploadDocument(this.currentProjectId, file).subscribe({
      next: (doc) => {
        this.documents = [doc, ...this.documents];
        this.selectedDocumentIds.add(doc.id);
        this.uploading = false;
        this.notificationService.success(`${file.name} a été importé et indexé.`, 'Document importé');
      },
      error: () => {
        this.uploading = false;
        this.notificationService.error(`Échec de l'upload de ${file.name}.`);
      }
    });

    input.value = '';
  }

  canLaunch(): boolean {
    return this.canManage && this.backlogValidated && !this.launching;
  }

  launch(): void {
    if (!this.canLaunch() || !this.currentProjectId) return;

    this.launching = true;

    this.pipelineService.launch(this.currentProjectId, PipelinePhase.DELIVERY, {
      prompt: this.promptText.trim() || undefined,
      documents: this.selectedDocumentIds.size ? Array.from(this.selectedDocumentIds) : undefined,
      meetings: this.selectedMeetingIds.size ? Array.from(this.selectedMeetingIds) : undefined
    }).subscribe({
      next: (run) => {
        this.currentRun = run;
        this.launching = false;
        this.notificationService.success('La phase Delivery a été générée avec succès.', 'Delivery terminé');
      },
      error: (err) => {
        this.launching = false;
        this.notificationService.error(err?.error?.detail || 'Échec du lancement de Delivery.');
      }
    });
  }

  validate(): void {
    if (!this.canManage || !this.currentRun || this.validating) return;

    this.validating = true;

    this.pipelineService.validate(this.currentRun.id).subscribe({
      next: (run) => {
        this.currentRun = run;
        this.validating = false;
        this.notificationService.success('La phase Delivery a été validée.', 'Delivery validé');
      },
      error: (err) => {
        this.validating = false;
        console.error(`[Delivery] Échec de la validation -- run=${this.currentRun?.id}`, err);
        const detail = err?.error?.detail || 'Échec de la validation.';
        this.notificationService.error(detail);
      }
    });
  }

  output(): DeliveryOutput | null {
    return this.currentRun?.output as DeliveryOutput ?? null;
  }

  assigneeFor(storyTitle: string): string | null {
    const assignment = (this.output()?.task_assignments || []).find(a => a.story_title === storyTitle);
    return assignment ? assignment.suggested_assignee : null;
  }

  statusLabel(): string {
    switch (this.currentRun?.status) {
      case PipelineStatus.COMPLETED: return 'Terminé — à valider';
      case PipelineStatus.FAILED: return 'Échec';
      case PipelineStatus.VALIDATED: return 'Validé';
      default: return '';
    }
  }

  statusClass(): string {
    switch (this.currentRun?.status) {
      case PipelineStatus.COMPLETED: return 'progress';
      case PipelineStatus.FAILED: return 'failed';
      case PipelineStatus.VALIDATED: return 'done';
      default: return 'todo';
    }
  }

}
