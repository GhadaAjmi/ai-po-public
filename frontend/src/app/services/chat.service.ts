import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ChatResponse, ConversationDto } from '../models/chat.model';
import { MemoryStats } from '../models/memory.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ChatService {

  private readonly baseUrl = `${environment.apiUrl}/api/memory/`;

  constructor(private http: HttpClient) {}

  getHistory(projectId: number, sessionId = 'default'): Observable<ConversationDto> {
    return this.http.get<ConversationDto>(`${this.baseUrl}chat/`, {
      params: { project: projectId, session_id: sessionId }
    });
  }

  sendMessage(projectId: number, message: string, sessionId = 'default'): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${this.baseUrl}chat/`, {
      project_id: projectId,
      message,
      session_id: sessionId
    });
  }

  getMemoryStats(projectId: number): Observable<MemoryStats> {
    return this.http.get<MemoryStats>(`${this.baseUrl}stats/`, {
      params: { project: projectId }
    });
  }
}
