import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { IUserStory, IUserStoryDetail, UserStoryStatus } from '../models/user-story.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class UserStoryService {

  private readonly baseUrl = `${environment.apiUrl}/api/backlog/user-stories/`;

  constructor(private http: HttpClient) {}

  getStories(projectId: number): Observable<IUserStory[]> {
    return this.http.get<IUserStory[]>(this.baseUrl, {
      params: new HttpParams().set('project', projectId).set('ordering', 'order')
    });
  }

  getStoryDetail(storyId: number): Observable<IUserStoryDetail> {
    return this.http.get<IUserStoryDetail>(`${this.baseUrl}${storyId}/`);
  }

  updateStatus(storyId: number, status: UserStoryStatus): Observable<IUserStory> {
    return this.http.patch<IUserStory>(`${this.baseUrl}${storyId}/`, { status });
  }
}
