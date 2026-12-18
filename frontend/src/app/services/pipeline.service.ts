import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { PhaseLaunchInput, PipelinePhase, PipelineRun } from '../models/pipeline.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PipelineService {

  private readonly baseUrl = `${environment.apiUrl}/api/pipeline/`;

  constructor(private http: HttpClient) {}

  launch(projectId: number, phase: PipelinePhase, input?: PhaseLaunchInput): Observable<PipelineRun> {
    return this.http.post<PipelineRun>(`${this.baseUrl}runs/`, {
      project: projectId,
      phase,
      ...input
    });
  }

  validate(runId: number): Observable<PipelineRun> {
    return this.http.post<PipelineRun>(`${this.baseUrl}runs/${runId}/validate/`, {});
  }

  listForProject(projectId: number): Observable<PipelineRun[]> {
    return this.http.get<PipelineRun[]>(`${this.baseUrl}runs/`, {
      params: { project: projectId }
    });
  }
}
