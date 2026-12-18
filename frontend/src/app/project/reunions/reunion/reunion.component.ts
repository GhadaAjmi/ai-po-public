/**
 * REUNION COMPONENT — Vue liste
 *
 * Refonte : ce composant n'affiche plus que la barre de stats, le
 * planificateur, et le tableau complet des reunions. L'ancien
 * enregistreur (carte Voice Assistant) n'apparait plus par defaut —
 * il se declenche uniquement via l'icone microphone dans la colonne
 * Actions du tableau (openRecorderFor). Les cartes Transcript,
 * Assistant IA, "Reunions" (liste dupliquee) et "Participants recents"
 * sont supprimees : tout leur contenu vit desormais dans
 * ReunionDetailsComponent, accessible via l'icone oeil (goToDetails).
 */

import { Component, OnDestroy, OnInit, ViewChild, ElementRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { MeetingService } from '../../../services/meeting.service';
import { NotificationService } from '../../../services/notification.service';
import {
  IMeeting,
  MeetingStatus,
  MeetingType,
  PaginatedResponse,
} from '../../../models/meeting.model';

export type RecordingMode = 'microphone' | 'file';

export interface RecordingState {
  mode: RecordingMode | null;
  meeting: IMeeting | null;
  isActive: boolean;
  progress: {
    status: 'idle' | 'recording' | 'uploading' | 'processing' | 'done';
    percentage: number;
    message: string;
  };
}

export interface AudioFile {
  file: File;
  name: string;
  size: string;
  type: string;
  duration: number;
  isVideo: boolean;
  previewUrl: string | null;
}

@Component({
  selector: 'app-reunion',
  templateUrl: './reunion.component.html',
  standalone: false,
  styleUrls: ['./reunion.component.css']
})
export class ReunionComponent implements OnInit, OnDestroy {

  public readonly MeetingStatus = MeetingStatus;
  public readonly MeetingType = MeetingType;

  meetings: IMeeting[] = [];

  // Enregistreur : n'apparait qu'apres un clic sur l'action micro
  recorderVisible = false;

  recordingState: RecordingState = {
    mode: null,
    meeting: null,
    isActive: false,
    progress: { status: 'idle', percentage: 0, message: '' }
  };

  get currentMeeting(): IMeeting | null {
    return this.recordingState.meeting;
  }

  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private recordingStream: MediaStream | null = null;
  private recordingTimer: ReturnType<typeof setInterval> | null = null;

  recordingDuration = 0;
  audioLevel = 0;
  waveformBars: number[] = [];

  selectedFile: AudioFile | null = null;
  isDragging = false;

  @ViewChild('videoPreview') videoPreview!: ElementRef<HTMLVideoElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animationFrame: number | null = null;

  totalMeetings = 0;
  completedMeetings = 0;
  processingMeetings = 0;
  failedMeetings = 0;
  pendingCount = 0;

  private readonly PROCESSING_STATUSES: MeetingStatus[] = [
    MeetingStatus.TRANSCRIBING,
    MeetingStatus.TRANSCRIBED,
    MeetingStatus.ANALYZING,
    MeetingStatus.ANALYZED,
    MeetingStatus.SAVED
  ];

  processingMeetingIds = new Set<string>();
  private readonly POLL_INTERVAL_MS = 4000;
  private readonly POLL_MAX_ATTEMPTS = 150;
  private activePollIntervals = new Map<string, ReturnType<typeof setInterval>>();

  loading = false;

  newMeetingForm = {
    title: '',
    date: '',
    time: '',
    type: MeetingType.DISCOVERY,
    projectId: ''
  };

  currentProjectId = '';

  constructor(
    public meetingService: MeetingService,
    private route: ActivatedRoute,
    private router: Router,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    this.newMeetingForm.projectId = this.currentProjectId;
    this.loadMeetings();
    this.initializeWaveformBars();
  }

  ngOnDestroy(): void {
    this.stopAllRecording();
    this.cleanupResources();
  }

  private stopAllRecording(): void {
    this.stopRecording();
    this.stopRecordingTimer();
    this.stopRecordingStream();
    this.stopAudioLevels();
  }

  private cleanupResources(): void {
    this.activePollIntervals.forEach(interval => clearInterval(interval));
    this.activePollIntervals.clear();
    if (this.selectedFile?.previewUrl) {
      URL.revokeObjectURL(this.selectedFile.previewUrl);
    }
  }

  private resolveProjectId(): string {
    let currentRoute: ActivatedRoute | null = this.route;
    while (currentRoute) {
      const projectId = currentRoute.snapshot.paramMap.get('projectId');
      const id = currentRoute.snapshot.paramMap.get('id');
      if (projectId) return projectId;
      if (id) return id;
      currentRoute = currentRoute.parent;
    }
    return '';
  }

  // ============================================================
  // LISTE DES RÉUNIONS
  // ============================================================

  loadMeetings(): void {
    this.loading = true;
    this.meetingService.getMeetings(this.currentProjectId).subscribe({
      next: (response: PaginatedResponse<IMeeting>) => {
        this.meetings = response.results ?? [];
        this.calculateStats();
        this.loading = false;
      },
      error: (err) => {
        console.error('❌ Erreur chargement réunions:', err);
        this.meetings = [];
        this.calculateStats();
        this.loading = false;
      }
    });
  }

  calculateStats(): void {
    if (!Array.isArray(this.meetings)) this.meetings = [];
    this.totalMeetings = this.meetings.length;
    this.completedMeetings = this.meetings.filter(m => m.status === MeetingStatus.COMPLETED).length;
    this.processingMeetings = this.meetings.filter(m => this.PROCESSING_STATUSES.includes(m.status)).length;
    this.failedMeetings = this.meetings.filter(m => m.status === MeetingStatus.FAILED).length;
    this.pendingCount = this.meetings.filter(m => m.status === MeetingStatus.RECORDED).length;
  }

  /**
   * Navigation vers la page de details complete (ReunionDetailsComponent).
   * Adapter le chemin ci-dessous a votre configuration de routes reelle
   * si "reunions/:id" n'est pas un enfant direct de la route actuelle.
   */
  goToDetails(meetingId: string): void {
    this.router.navigate([meetingId], { relativeTo: this.route });
  }

  // ============================================================
  // CRÉATION / PLANIFICATION
  // ============================================================

  createMeeting(): void {
    if (!this.newMeetingForm.title || !this.newMeetingForm.date || !this.newMeetingForm.time) {
      this.notificationService.warning('Veuillez remplir tous les champs.');
      return;
    }
    if (!this.currentProjectId) {
      this.notificationService.warning('Aucun projet sélectionné.');
      return;
    }

    const scheduledAt = `${this.newMeetingForm.date}T${this.newMeetingForm.time}:00Z`;
    const payload = {
      project: this.currentProjectId,
      title: this.newMeetingForm.title,
      meeting_type: this.newMeetingForm.type,
      scheduled_at: scheduledAt,
      description: '',
      objectives: ''
    };

    this.meetingService.createMeeting(payload).subscribe({
      next: (meeting) => {
        this.meetings.unshift(meeting);
        this.calculateStats();
        this.newMeetingForm = {
          title: '', date: '', time: '',
          type: MeetingType.DISCOVERY,
          projectId: this.currentProjectId
        };
        this.notificationService.success(`"${meeting.title}" a été planifiée.`, 'Réunion créée');
      },
      error: (error) => {
        console.error('❌ Erreur création réunion:', error);
        this.notificationService.error('Erreur lors de la création de la réunion.');
      }
    });
  }

  createNewMeeting(): void {
    const input = document.querySelector('.planner-form input') as HTMLInputElement | null;
    input?.focus();
  }

  // ============================================================
  // OUVERTURE/FERMETURE DE L'ENREGISTREUR (déclenché par l'action micro)
  // ============================================================

  openRecorderFor(meeting: IMeeting): void {
    this.recordingState = {
      mode: null,
      meeting,
      isActive: false,
      progress: { status: 'idle', percentage: 0, message: '' }
    };
    this.recorderVisible = true;
  }

  closeRecorder(): void {
    this.cancelRecordingMode();
    this.recorderVisible = false;
  }

  // ============================================================
  // MODES D'ENREGISTREMENT
  // ============================================================

  startMicrophoneMode(): void {
    if (!this.recordingState.meeting) {
      this.notificationService.warning('Aucune réunion ciblée.');
      return;
    }

    if (this.recordingState.meeting.status !== MeetingStatus.CREATED &&
        this.recordingState.meeting.status !== MeetingStatus.FAILED) {
      this.notificationService.warning(`La réunion est en statut "${this.recordingState.meeting.status}".`);
      return;
    }

    this.recordingState.mode = 'microphone';
    this.recordingState.progress = {
      status: 'recording', percentage: 0, message: '🎙️ Préparation du microphone...'
    };

    this.startMicrophoneRecording();
  }

  startFileMode(): void {
    if (!this.recordingState.meeting) {
      this.notificationService.warning('Aucune réunion ciblée.');
      return;
    }

    if (this.recordingState.meeting.status !== MeetingStatus.CREATED &&
        this.recordingState.meeting.status !== MeetingStatus.FAILED) {
      this.notificationService.warning(`La réunion est en statut "${this.recordingState.meeting.status}".`);
      return;
    }

    const meeting = this.recordingState.meeting;

    this.recordingState.mode = 'file';
    this.recordingState.progress = { status: 'uploading', percentage: 0, message: '⏳ Préparation de l\'import...' };

    this.meetingService.startRecording(meeting.id, { scheduled_at: meeting.scheduled_at }).subscribe({
      next: () => {
        meeting.status = MeetingStatus.RECORDING;
        const idx = this.meetings.findIndex(m => m.id === meeting.id);
        if (idx >= 0) this.meetings[idx] = { ...this.meetings[idx], status: MeetingStatus.RECORDING };

        this.recordingState.progress = { status: 'idle', percentage: 0, message: '📁 Sélectionnez un fichier audio ou vidéo' };

        setTimeout(() => this.fileInput?.nativeElement?.click(), 0);
      },
      error: (error) => {
        console.error('❌ Erreur démarrage import fichier:', error);
        this.notificationService.error("Impossible de préparer l'import du fichier.");
        this.recordingState.mode = null;
      }
    });
  }

  cancelRecordingMode(): void {
    if (this.recordingState.mode === 'microphone') this.stopRecording();

    this.recordingState = {
      mode: null, meeting: null, isActive: false,
      progress: { status: 'idle', percentage: 0, message: '' }
    };
    this.selectedFile = null;
  }

  // ============================================================
  // MICROPHONE
  // ============================================================

  startMicrophoneRecording(): void {
    if (!this.recordingState.meeting) return;

    this.checkMicrophonePermissions().then(hasPermission => {
      if (!hasPermission) {
        this.notificationService.error("Impossible d'accéder au microphone.");
        return;
      }

      this.meetingService.startRecording(this.recordingState.meeting!.id, {
        scheduled_at: this.recordingState.meeting!.scheduled_at
      }).subscribe({
        next: () => this.openMicrophone(this.recordingState.meeting!),
        error: () => {
          this.recordingState.progress.message = '❌ Erreur démarrage enregistrement';
          this.notificationService.error("Impossible de démarrer l'enregistrement.");
        }
      });
    });
  }

  private async checkMicrophonePermissions(): Promise<boolean> {
    try {
      const permissionStatus = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (permissionStatus.state === 'denied') return false;
      if (permissionStatus.state === 'prompt') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      }
      return true;
    } catch {
      return false;
    }
  }

  private openMicrophone(meeting: IMeeting): void {
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, sampleRate: 48000 }
    }).then(stream => {
      if (stream.getAudioTracks().length === 0) throw new Error('Aucune piste audio trouvée');

      this.recordingStream = stream;
      this.audioChunks = [];
      this.startAudioVisualization(stream);

      const mimeType = this.getBestAudioMimeType();
      try {
        this.mediaRecorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 128000 });
      } catch {
        this.mediaRecorder = new MediaRecorder(stream);
      }

      this.mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) this.audioChunks.push(e.data); };
      this.mediaRecorder.onstop = () => { this.stopAudioLevels(); this.finalizeMicrophoneRecording(meeting); };

      this.mediaRecorder.start(1000);
      this.recordingState.isActive = true;
      this.recordingState.progress.message = '🎙️ Enregistrement en cours...';
      this.recordingDuration = 0;
      this.startRecordingTimer();
    }).catch(() => {
      this.recordingState.progress.message = '❌ Erreur accès microphone';
      this.notificationService.error("Impossible d'accéder au microphone.");
    });
  }

  private finalizeMicrophoneRecording(meeting: IMeeting): void {
    if (this.audioChunks.length === 0) {
      this.notificationService.warning("L'enregistrement est vide.");
      return;
    }

    const mimeType = this.audioChunks[0]?.type || 'audio/webm';
    const blob = new Blob(this.audioChunks, { type: mimeType });
    if (blob.size === 0) {
      this.notificationService.warning("L'enregistrement est vide.");
      return;
    }

    this.verifyAudioBlob(blob).then(isValid => {
      if (!isValid) {
        this.notificationService.error("L'enregistrement audio semble corrompu.");
        return;
      }
      const extension = this.getFileExtensionFromMimeType(mimeType);
      const file = new File([blob], `meeting-${meeting.id}-${Date.now()}.${extension}`, { type: mimeType });

      this.recordingState.progress.status = 'uploading';
      this.recordingState.progress.message = '📤 Upload en cours...';
      this.uploadAudio(meeting.id, file, this.recordingDuration);
    });
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') this.mediaRecorder.stop();
    this.recordingState.isActive = false;
    this.stopRecordingTimer();
    this.stopRecordingStream();
  }

  private startRecordingTimer(): void {
    this.stopRecordingTimer();
    this.recordingTimer = setInterval(() => this.recordingDuration++, 1000);
  }

  private stopRecordingTimer(): void {
    if (this.recordingTimer) { clearInterval(this.recordingTimer); this.recordingTimer = null; }
  }

  private stopRecordingStream(): void {
    if (this.recordingStream) { this.recordingStream.getTracks().forEach(t => t.stop()); this.recordingStream = null; }
  }

  private getBestAudioMimeType(): string {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4', 'audio/wav'];
    for (const type of types) if (MediaRecorder.isTypeSupported(type)) return type;
    return '';
  }

  private getFileExtensionFromMimeType(mimeType: string): string {
    const baseType = (mimeType || '').split(';')[0].trim().toLowerCase();
    const extensions: Record<string, string> = {
      'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3'
    };
    return extensions[baseType] || 'webm';
  }

  private async verifyAudioBlob(blob: Blob): Promise<boolean> {
    return new Promise((resolve) => {
      let resolved = false;
      const safeResolve = (v: boolean) => { if (!resolved) { resolved = true; resolve(v); } };
      try {
        const url = URL.createObjectURL(blob);
        const audio = new Audio();
        const timeoutId = setTimeout(() => { URL.revokeObjectURL(url); safeResolve(false); }, 5000);
        audio.onloadedmetadata = () => { clearTimeout(timeoutId); URL.revokeObjectURL(url); safeResolve(audio.duration > 0); };
        audio.onerror = () => { clearTimeout(timeoutId); URL.revokeObjectURL(url); safeResolve(false); };
        audio.src = url;
        audio.load();
      } catch {
        safeResolve(false);
      }
    });
  }

  // ============================================================
  // IMPORT DE FICHIER
  // ============================================================

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!this.recordingState.meeting) { this.notificationService.warning('Aucune réunion ciblée.'); return; }
    if (!file) return;
    this.processSelectedFile(file);
  }

  private processSelectedFile(file: File): void {
    const isAllowed = file.type.startsWith('audio/') || file.type.startsWith('video/');
    if (!isAllowed) { this.notificationService.warning('Format non supporté.'); return; }

    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) { this.notificationService.warning(`Fichier trop volumineux (max ${this.formatFileSize(maxSize)}).`); return; }

    const meeting = this.recordingState.meeting;
    if (!meeting) { this.notificationService.warning('Aucune réunion ciblée.'); return; }

    const audioFile: AudioFile = {
      file, name: file.name, size: this.formatFileSize(file.size), type: file.type || 'unknown',
      duration: 0, isVideo: file.type.startsWith('video/'), previewUrl: null
    };
    if (audioFile.isVideo) audioFile.previewUrl = URL.createObjectURL(file);

    this.selectedFile = audioFile;
    this.recordingState.progress.status = 'uploading';
    this.recordingState.progress.message = '📤 Analyse du fichier...';

    this.extractFileDuration(audioFile).then(() => {
      this.uploadAudio(meeting.id, audioFile.file, audioFile.duration);
    });
  }

  private extractFileDuration(audioFile: AudioFile): Promise<void> {
    return new Promise((resolve) => {
      let resolved = false;
      const safeResolve = () => { if (!resolved) { resolved = true; resolve(); } };
      const fallback = setTimeout(safeResolve, 3000);

      try {
        if (audioFile.isVideo && this.videoPreview?.nativeElement) {
          const videoElement = this.videoPreview.nativeElement;
          videoElement.onloadedmetadata = () => { audioFile.duration = Math.floor(videoElement.duration); clearTimeout(fallback); safeResolve(); };
          if (videoElement.readyState >= 1) { audioFile.duration = Math.floor(videoElement.duration); clearTimeout(fallback); safeResolve(); }
        } else {
          const objectUrl = URL.createObjectURL(audioFile.file);
          const audio = new Audio();
          audio.onloadedmetadata = () => { audioFile.duration = Math.floor(audio.duration); URL.revokeObjectURL(objectUrl); clearTimeout(fallback); safeResolve(); };
          audio.onerror = () => { URL.revokeObjectURL(objectUrl); clearTimeout(fallback); safeResolve(); };
          audio.src = objectUrl;
          audio.load();
        }
      } catch {
        clearTimeout(fallback);
        safeResolve();
      }
    });
  }

  // ============================================================
  // UPLOAD & TRAITEMENT
  // ============================================================

  private uploadAudio(meetingId: string, file: File, durationSeconds: number): void {
    this.meetingService.uploadRecording(meetingId, { audio_file: file, file_name: file.name, duration_seconds: durationSeconds }).subscribe({
      next: () => {
        const idx = this.meetings.findIndex(m => m.id === meetingId);
        if (idx >= 0) { this.meetings[idx] = { ...this.meetings[idx], status: MeetingStatus.RECORDED }; this.calculateStats(); }

        this.recordingState.progress = { status: 'processing', percentage: 100, message: '⏳ Traitement IA en cours...' };
        this.launchProcessing(meetingId);

        this.notificationService.success('Fichier envoyé, traitement IA lancé.', 'Upload terminé');
        setTimeout(() => { this.resetRecordingState(); this.loadMeetings(); }, 1500);
      },
      error: () => {
        this.recordingState.progress = { ...this.recordingState.progress, status: 'idle', message: '❌ Erreur lors de l\'upload' };
        this.notificationService.error("Erreur lors de l'upload.");
      }
    });
  }

  private resetRecordingState(): void {
    this.recordingState = { mode: null, meeting: null, isActive: false, progress: { status: 'idle', percentage: 0, message: '' } };
    this.selectedFile = null;
    this.recorderVisible = false;
    if (this.fileInput) this.fileInput.nativeElement.value = '';
  }

  onDragOver(event: DragEvent): void { event.preventDefault(); event.stopPropagation(); this.isDragging = true; }
  onDragLeave(event: DragEvent): void { event.preventDefault(); event.stopPropagation(); this.isDragging = false; }

  onDrop(event: DragEvent): void {
    event.preventDefault(); event.stopPropagation(); this.isDragging = false;
    if (!this.recordingState.meeting) { this.notificationService.warning('Aucune réunion ciblée.'); return; }
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) this.processSelectedFile(files[0]);
  }

  private startAudioVisualization(stream: MediaStream): void {
    try {
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      const updateLevel = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        this.audioLevel = (dataArray.reduce((a, b) => a + b, 0) / dataArray.length / 255) * 100;
        this.updateWaveform(dataArray);
        this.animationFrame = requestAnimationFrame(updateLevel);
      };
      updateLevel();
    } catch (error) {
      console.error('Erreur analyse audio:', error);
    }
  }

  private stopAudioLevels(): void {
    if (this.animationFrame) { cancelAnimationFrame(this.animationFrame); this.animationFrame = null; }
    if (this.audioContext) { this.audioContext.close(); this.audioContext = null; }
    this.analyser = null;
    this.audioLevel = 0;
  }

  private initializeWaveformBars(): void { this.waveformBars = Array(20).fill(10); }

  private updateWaveform(dataArray: Uint8Array): void {
    const step = Math.floor(dataArray.length / this.waveformBars.length);
    this.waveformBars = this.waveformBars.map((_, i) => Math.max(5, ((dataArray[i * step] || 0) / 255) * 80 + 10));
  }

  launchProcessing(meetingId: string): void {
    const meeting = this.meetings.find(m => m.id === meetingId);
    if (!meeting) return;

    if (meeting.status !== MeetingStatus.RECORDED && meeting.status !== MeetingStatus.FAILED) {
      this.notificationService.warning('La réunion doit être en statut "Enregistrée" ou "Échouée".');
      return;
    }
    if (this.processingMeetingIds.has(meetingId)) return;

    this.processingMeetingIds.add(meetingId);

    this.meetingService.launchProcessing(meetingId, { force: false }).subscribe({
      next: () => { this.loadMeetings(); this.pollProcessingStatus(meetingId); },
      error: () => {
        this.notificationService.error('Erreur lors du lancement du traitement.');
        this.processingMeetingIds.delete(meetingId);
      }
    });
  }

  pollProcessingStatus(meetingId: string): void {
    const existing = this.activePollIntervals.get(meetingId);
    if (existing) clearInterval(existing);

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      this.meetingService.getProcessingStatus(meetingId).subscribe({
        next: (statusResponse) => {
          this.loadMeetings();
          const isDone = statusResponse.meeting_status === MeetingStatus.COMPLETED || statusResponse.meeting_status === MeetingStatus.FAILED;
          if (isDone) {
            clearInterval(interval);
            this.activePollIntervals.delete(meetingId);
            this.processingMeetingIds.delete(meetingId);
            if (statusResponse.meeting_status === MeetingStatus.FAILED) {
              this.notificationService.error('Le traitement IA a échoué.');
            } else {
              this.notificationService.success('Traitement IA terminé avec succès !');
            }
          }
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 404) {
            clearInterval(interval);
            this.activePollIntervals.delete(meetingId);
            this.processingMeetingIds.delete(meetingId);
          }
        }
      });

      if (attempts >= this.POLL_MAX_ATTEMPTS) {
        clearInterval(interval);
        this.activePollIntervals.delete(meetingId);
        this.processingMeetingIds.delete(meetingId);
        this.notificationService.warning('Le traitement prend plus de temps que prévu.');
      }
    }, this.POLL_INTERVAL_MS);

    this.activePollIntervals.set(meetingId, interval);
  }

  isMeetingProcessing(meeting: IMeeting): boolean {
    return this.processingMeetingIds.has(meeting.id) || this.PROCESSING_STATUSES.includes(meeting.status);
  }

  deleteMeeting(id: string): void {
    if (!confirm('Voulez-vous supprimer cette réunion ?')) return;
    this.meetingService.deleteMeeting(id).subscribe({
      next: () => {
        this.meetings = this.meetings.filter(m => m.id !== id);
        this.calculateStats();
        this.notificationService.success('La réunion a été supprimée.');
      },
      error: (error) => {
        console.error('❌ Erreur suppression:', error);
        this.notificationService.error('Impossible de supprimer cette réunion.');
      }
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatRecordingTime(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60), secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  getMeetingStatusLabel(status: MeetingStatus): string { return this.meetingService.getMeetingStatusLabel(status); }
  getMeetingTypeLabel(type: string): string { return this.meetingService.getMeetingTypeLabel(type); }
  getMeetingStatusColor(status: MeetingStatus): string { return this.meetingService.getMeetingStatusColor(status); }
}