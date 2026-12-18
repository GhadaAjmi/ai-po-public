import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { IEpic } from '../models/epic.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class EpicService {

  private readonly baseUrl = `${environment.apiUrl}/api/backlog/`;

  constructor(private http: HttpClient) {}

  getEpics(projectId: number): Observable<IEpic[]> {
    return this.http.get<IEpic[]>(`${this.baseUrl}epics/`, {
      params: new HttpParams().set('project', projectId)
    });
  }
}
