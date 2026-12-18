import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Skill, UserSkill } from '../models/skill.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SkillService {

  private apiUrl = `${environment.apiUrl}/api/skills`;

  constructor(private http: HttpClient) {}

  // =========================
  // Skills
  // =========================

  getSkills(): Observable<Skill[]> {
    return this.http.get<Skill[]>(`${this.apiUrl}/all/`);
  }

  getSkill(id: number): Observable<Skill> {
    return this.http.get<Skill>(`${this.apiUrl}/${id}/`);
  }

  createSkill(skill: Partial<Skill>): Observable<Skill> {
    return this.http.post<Skill>(`${this.apiUrl}/all/`, skill);
  }

  updateSkill(id: number, skill: Partial<Skill>): Observable<Skill> {
    return this.http.put<Skill>(`${this.apiUrl}/all/${id}/`, skill);
  }

  deleteSkill(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/all/${id}/`);
  }

  // =========================
  // User Skills
  // =========================

  getUserSkills(): Observable<UserSkill[]> {
    return this.http.get<UserSkill[]>(`${this.apiUrl}/user-skills/`);
  }

  getUserSkill(id: number): Observable<UserSkill> {
    return this.http.get<UserSkill>(`${this.apiUrl}/user-skills/${id}/`);
  }

  addUserSkill(userSkill: Partial<UserSkill>): Observable<UserSkill> {
    return this.http.post<UserSkill>(`${this.apiUrl}/user-skills/`, userSkill);
  }

  updateUserSkill(id: number, userSkill: Partial<UserSkill>): Observable<UserSkill> {
    return this.http.put<UserSkill>(`${this.apiUrl}/user-skills/${id}/`, userSkill);
  }

  deleteUserSkill(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/user-skills/${id}/`);
  }

}