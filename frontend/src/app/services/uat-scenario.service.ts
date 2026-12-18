import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { IUatScenario, UatScenarioStatus } from '../models/user-story.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class UatScenarioService {

  private readonly baseUrl = `${environment.apiUrl}/api/backlog/uat-scenarios/`;

  constructor(private http: HttpClient) {}

  getScenarios(projectId: number): Observable<IUatScenario[]> {
    return this.http.get<IUatScenario[]>(this.baseUrl, {
      params: new HttpParams().set('project', projectId)
    });
  }

  markResult(scenarioId: number, status: UatScenarioStatus): Observable<IUatScenario> {
    return this.http.patch<IUatScenario>(`${this.baseUrl}${scenarioId}/mark-result/`, { status });
  }
}
