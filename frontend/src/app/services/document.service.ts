import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  IDocument,
  DocumentStatus,
  DocumentStatsResponse,
  PaginatedResponse,
} from '../models/document.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DocumentService {

  private readonly baseUrl = `${environment.apiUrl}/api/documents/`;

  constructor(private http: HttpClient) {}

  getDocuments(projectId?: number): Observable<PaginatedResponse<IDocument>> {
    let params = new HttpParams();
    if (projectId) params = params.set('project', projectId);
    return this.http.get<PaginatedResponse<IDocument>>(this.baseUrl, { params });
  }

  uploadDocument(projectId: number, file: File, title?: string): Observable<IDocument> {
    const formData = new FormData();
    formData.append('project', String(projectId));
    formData.append('file', file);
    if (title) formData.append('title', title);
    return this.http.post<IDocument>(this.baseUrl, formData);
  }

  deleteDocument(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${id}/`);
  }

  reindexDocument(id: number): Observable<IDocument> {
    return this.http.post<IDocument>(`${this.baseUrl}${id}/reindex/`, {});
  }

  getStats(projectId?: number): Observable<DocumentStatsResponse> {
    let params = new HttpParams();
    if (projectId) params = params.set('project', projectId);
    return this.http.get<DocumentStatsResponse>(`${this.baseUrl}stats/`, { params });
  }

  getStatusLabel(status: DocumentStatus): string {
    const labels: Record<DocumentStatus, string> = {
      [DocumentStatus.QUEUED]: 'En file d\'attente',
      [DocumentStatus.PROCESSING]: 'En cours',
      [DocumentStatus.INDEXED]: 'Indexé',
      [DocumentStatus.FAILED]: 'Échec',
    };
    return labels[status] || status;
  }

  getStatusClass(status: DocumentStatus): string {
    const classes: Record<DocumentStatus, string> = {
      [DocumentStatus.QUEUED]: 'todo',
      [DocumentStatus.PROCESSING]: 'progress',
      [DocumentStatus.INDEXED]: 'done',
      [DocumentStatus.FAILED]: 'failed',
    };
    return classes[status] || 'todo';
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}