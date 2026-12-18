import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IDocument, DocumentStatus } from '../../models/document.model';
import { IMeeting, MeetingStatus } from '../../models/meeting.model';
import {
  PipelinePhase,
  PipelineRun,
  PipelineStatus,
  RequirementsOutput
} from '../../models/pipeline.model';
import { DocumentService } from '../../services/document.service';
import { MeetingService } from '../../services/meeting.service';
import { PipelineService } from '../../services/pipeline.service';
import { NotificationService } from '../../services/notification.service';
import { currentUserCanManageProjects } from '../../models/user.model';

@Component({
  selector: 'app-requirements',
  standalone: false,
  templateUrl: './requirements.component.html',
  styleUrls: ['./requirements.component.css']
})
export class RequirementsComponent implements OnInit {
  activeSection = 'requirements-lab';

  readonly PipelineStatus = PipelineStatus;

  currentProjectId = 0;
  discoveryValidated = false;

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
        this.currentRun = runs.find(r => r.phase === PipelinePhase.REQUIREMENTS) ?? null;
        this.discoveryValidated = runs.some(
          r => r.phase === PipelinePhase.DISCOVERY && r.status === PipelineStatus.VALIDATED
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
    return this.canManage && this.discoveryValidated && !this.launching;
  }

  launch(): void {
    if (!this.canLaunch() || !this.currentProjectId) return;

    this.launching = true;

    this.pipelineService.launch(this.currentProjectId, PipelinePhase.REQUIREMENTS, {
      prompt: this.promptText.trim() || undefined,
      documents: this.selectedDocumentIds.size ? Array.from(this.selectedDocumentIds) : undefined,
      meetings: this.selectedMeetingIds.size ? Array.from(this.selectedMeetingIds) : undefined
    }).subscribe({
      next: (run) => {
        this.currentRun = run;
        this.launching = false;
        this.notificationService.success('La phase Requirements a été générée avec succès.', 'Requirements terminé');
      },
      error: (err) => {
        this.launching = false;
        this.notificationService.error(err?.error?.detail || 'Échec du lancement de Requirements.');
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
        this.notificationService.success('La phase Requirements a été validée.', 'Requirements validé');
      },
      error: () => {
        this.validating = false;
        this.notificationService.error('Échec de la validation.');
      }
    });
  }

  output(): RequirementsOutput | null {
    return this.currentRun?.output as RequirementsOutput ?? null;
  }

  storiesFor(requirementTitle: string): RequirementsOutput['user_stories'] {
    return (this.output()?.user_stories || []).filter(s => s.requirement_title === requirementTitle);
  }

  criteriaFor(storyTitle: string): RequirementsOutput['acceptance_criteria'] {
    return (this.output()?.acceptance_criteria || []).filter(c => c.story_title === storyTitle);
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

  priorityClass(priority: string): string {
    if (priority === 'CRITICAL' || priority === 'HIGH') return 'failed';
    if (priority === 'MEDIUM') return 'progress';
    return 'todo';
  }

  riskClass(level: string): string {
    if (level === 'High') return 'failed';
    if (level === 'Medium') return 'progress';
    return 'todo';
  }
}
