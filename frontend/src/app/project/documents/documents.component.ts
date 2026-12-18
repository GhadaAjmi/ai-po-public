import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IDocument, DocumentStatsResponse } from '../../models/document.model';
import { DocumentService } from '../../services/document.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-documents',
  templateUrl: './documents.component.html',
  standalone: false,
  styleUrls: ['./documents.component.css']
})
export class DocumentsComponent implements OnInit {
  activeSection = 'documents';
  searchTerm = '';

  docs: IDocument[] = [];
  stats: DocumentStatsResponse | null = null;
  loading = false;
  currentProjectId : number = 0;

  private pollInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    public documentService: DocumentService,
    private route: ActivatedRoute,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.currentProjectId = this.resolveProjectId();
    this.loadDocuments();
    this.loadStats();
  }

  ngOnDestroy(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  private resolveProjectId(): number {
    let currentRoute: ActivatedRoute | null = this.route;
    while (currentRoute) {
      const projectId = currentRoute.snapshot.paramMap.get('projectId');
      const id = currentRoute.snapshot.paramMap.get('id');
      if (projectId) return Number(projectId);
      if (id) return Number(id);
      currentRoute = currentRoute.parent;
    }
    return 0;
  }

  loadDocuments(): void {
    this.loading = true;
    this.documentService.getDocuments(this.currentProjectId).subscribe({
      next: (response) => {
        this.docs = response.results ?? [];
        this.loading = false;
        this.pollIfProcessing();
      },
      error: (err) => {
        this.docs = [];
        this.loading = false;
      }
    });
  }

  loadStats(): void {
    this.documentService.getStats(this.currentProjectId).subscribe({
      next: (stats) => {
        this.stats = stats;
      },
      error: (err) => {
        this.stats = null;
      }
    });
  }

  /**
   * Poll simple tant qu'au moins un document est QUEUED/PROCESSING —
   * l'indexation se fait en arriere-plan via Celery, sans notification
   * push, donc on rafraichit periodiquement.
   */
  private pollIfProcessing(): void {
    const hasPending = this.docs.some(d => d.status === 'QUEUED' || d.status === 'PROCESSING');
    if (this.pollInterval) { clearInterval(this.pollInterval); this.pollInterval = null; }

    if (hasPending) {
      this.pollInterval = setInterval(() => {
        this.loadDocuments();
        this.loadStats();
      }, 4000);
    }
  }

  get filteredDocs(): IDocument[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.docs;
    return this.docs.filter(doc =>
      doc.title.toLowerCase().includes(term) ||
      doc.document_type.toLowerCase().includes(term) ||
      doc.status.toLowerCase().includes(term)
    );
  }

  uploadDocument(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    if (!this.currentProjectId) {
      this.notificationService.warning('Aucun projet sélectionné.');
      return;
    }

    Array.from(input.files).forEach(file => {
      this.documentService.uploadDocument(this.currentProjectId, file).subscribe({
        next: (doc) => {
          this.docs = [doc, ...this.docs];
          this.loadStats();
          this.pollIfProcessing();
          this.notificationService.success(`${file.name} a été importé.`, 'Document importé');
        },
        error: (err) => {
          console.error('❌ Erreur upload document:', err);
          this.notificationService.error(`Échec de l'upload de ${file.name}.`);
        }
      });
    });

    input.value = '';
  }

  deleteDocument(docId: number): void {
    if (!confirm('Supprimer ce document ?')) return;
    this.documentService.deleteDocument(docId).subscribe({
      next: () => {
        this.docs = this.docs.filter(d => d.id !== docId);
        this.loadStats();
        this.notificationService.success('Le document a été supprimé.');
      },
      error: (err) => {
        console.error('❌ Erreur suppression document:', err);
        this.notificationService.error('Impossible de supprimer ce document.');
      }
    });
  }

  reindexDocument(doc: IDocument): void {
    this.documentService.reindexDocument(doc.id).subscribe({
      next: (updated) => {
        const idx = this.docs.findIndex(d => d.id === updated.id);
        if (idx >= 0) this.docs[idx] = updated;
        this.pollIfProcessing();
        this.notificationService.success(`Réindexation de "${doc.title}" relancée.`);
      },
      error: () => this.notificationService.error("Impossible de relancer l'indexation.")
    });
  }
viewDocument(doc: IDocument): void {
  if (!doc.file) {
    this.notificationService.warning('Aucun fichier disponible pour ce document.');
    return;
  }
  window.open(doc.file, '_blank');
}
  inspectDocument(doc: IDocument): void {
    if (doc.status === 'FAILED' && doc.error_message) {
      this.notificationService.error(doc.error_message, doc.title);
    } else {
      window.open(doc.file, '_blank');
    }
  }

  getDocumentIcon(type: string): string {
    if (type === 'PDF') return 'fa-solid fa-file-pdf';
    if (type === 'DOCX') return 'fa-solid fa-file-word';
    if (type === 'XLSX') return 'fa-solid fa-file-excel';
    return 'fa-solid fa-file-lines';
  }
}