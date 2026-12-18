import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IDocument, DocumentStatus } from '../../models/document.model';
import { IMeeting, MeetingStatus } from '../../models/meeting.model';
import {
  MonitoringOutput,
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
  selector: 'app-monitoring-lab',
  standalone: false,
  templateUrl: './monitoring-lab.component.html',
  styleUrls: ['./monitoring-lab.component.css']
})
export class MonitoringLabComponent implements OnInit {
  activeSection = 'monitoring-lab';

  readonly PipelineStatus = PipelineStatus;

  currentProjectId = 0;
  deliveryValidated = false;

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
        this.currentRun = runs.find(r => r.phase === PipelinePhase.MONITORING) ?? null;
        this.deliveryValidated = runs.some(
          r => r.phase === PipelinePhase.DELIVERY && r.status === PipelineStatus.VALIDATED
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
    return this.canManage && this.deliveryValidated && !this.launching;
  }

  launch(): void {
    if (!this.canLaunch() || !this.currentProjectId) return;

    this.launching = true;

    this.pipelineService.launch(this.currentProjectId, PipelinePhase.MONITORING, {
      prompt: this.promptText.trim() || undefined,
      documents: this.selectedDocumentIds.size ? Array.from(this.selectedDocumentIds) : undefined,
      meetings: this.selectedMeetingIds.size ? Array.from(this.selectedMeetingIds) : undefined
    }).subscribe({
      next: (run) => {
        this.currentRun = run;
        this.launching = false;
        this.notificationService.success('La phase Monitoring a été générée avec succès.', 'Monitoring terminé');
      },
      error: (err) => {
        this.launching = false;
        this.notificationService.error(err?.error?.detail || 'Échec du lancement de Monitoring.');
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
        this.notificationService.success('La phase Monitoring a été validée.', 'Monitoring validé');
      },
      error: () => {
        this.validating = false;
        this.notificationService.error('Échec de la validation.');
      }
    });
  }

  output(): MonitoringOutput | null {
    return this.currentRun?.output as MonitoringOutput ?? null;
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

  riskClass(level: string): string {
    if (level === 'High') return 'failed';
    if (level === 'Medium') return 'progress';
    return 'todo';
  }
}
