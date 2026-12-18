// src/app/features/projects/services/project.service.ts

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import {
  Project,
  CreateProjectRequest,
  UpdateProjectRequest,
  ProjectMembership,
  ProjectRequiredSkill,
  MemberSuggestion
} from '../models/project.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {

  private readonly apiUrl = `${environment.apiUrl}/api/projects`;

  private readonly projectsSubject = new BehaviorSubject<Project[]>([]);
  readonly projects$ = this.projectsSubject.asObservable();

  private readonly currentProjectSubject = new BehaviorSubject<Project | null>(null);
  readonly currentProject$ = this.currentProjectSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadProjects();
  }

  // =====================================================
  // Projects
  // =====================================================

  /**
   * Get all projects.
   */
  getProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.apiUrl}/`).pipe(
      tap(projects => this.projectsSubject.next(projects))
    );
  }

  /**
   * Get project by id.
   */
  getProject(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.apiUrl}/${id}/`).pipe(
      tap(project => this.currentProjectSubject.next(project))
    );
  }

  /**
   * Create project.
   */
  createProject(project: CreateProjectRequest): Observable<Project> {
    return this.http.post<Project>(`${this.apiUrl}/`, project).pipe(
      tap(createdProject => {
        this.projectsSubject.next([
          createdProject,
          ...this.projectsSubject.value
        ]);
      })
    );
  }

  /**
   * Update project.
   */
  updateProject(
    id: number,
    project: UpdateProjectRequest
  ): Observable<Project> {

    return this.http.patch<Project>(
      `${this.apiUrl}/${id}/`,
      project
    ).pipe(
      tap(updatedProject => {

        const updatedProjects = this.projectsSubject.value.map(project =>
          project.id === id ? updatedProject : project
        );

        this.projectsSubject.next(updatedProjects);

        if (this.currentProjectSubject.value?.id === id) {
          this.currentProjectSubject.next(updatedProject);
        }
      })
    );
  }

  /**
   * Delete project.
   */
  deleteProject(id: number): Observable<void> {

    return this.http.delete<void>(`${this.apiUrl}/${id}/`).pipe(
      tap(() => {

        const projects = this.projectsSubject.value.filter(
          project => project.id !== id
        );

        this.projectsSubject.next(projects);

        if (this.currentProjectSubject.value?.id === id) {
          this.currentProjectSubject.next(null);
        }
      })
    );
  }

  // =====================================================
  // Helpers
  // =====================================================

  /**
   * Reload all projects.
   */
  loadProjects(): void {
    this.getProjects().subscribe();
  }

  /**
   * Returns cached projects.
   */
  getCurrentProjects(): Project[] {
    return this.projectsSubject.value;
  }

  /**
   * Returns the currently selected project.
   */
  getCurrentProject(): Project | null {
    return this.currentProjectSubject.value;
  }

  /**
   * Stores the selected project.
   */
  setCurrentProject(project: Project | null): void {
    this.currentProjectSubject.next(project);
  }
// ==============================================================
  // GESTION DE L'ÉQUIPE DU PROJET
  // ==============================================================
/**
 * Récupère la liste des membres (avec rôle) d'un projet
 * GET /api/projects/{id}/members/
 */
getMembers(projectId: number): Observable<ProjectMembership[]> {
  return this.http.get<ProjectMembership[]>(`${this.apiUrl}/${projectId}/members/`);
}

/**
 * Invite un utilisateur existant par email avec un rôle
 * POST /api/projects/{id}/members/invite/
 */
inviteMember(
  projectId: number,
  payload: { email: string; role: string }
): Observable<ProjectMembership> {
  return this.http.post<ProjectMembership>(
    `${this.apiUrl}/${projectId}/members/invite/`,
    payload
  );
}

/**
 * Met à jour le rôle d'un membre
 * PATCH /api/projects/{id}/members/{membershipId}/
 */
updateMemberRole(
  projectId: number,
  membershipId: number,
  role: string
): Observable<ProjectMembership> {
  return this.http.patch<ProjectMembership>(
    `${this.apiUrl}/${projectId}/members/${membershipId}/`,
    { role }
  );
}

/**
 * Retire un membre du projet
 * DELETE /api/projects/{id}/members/{membershipId}/
 */
removeMember(projectId: number, membershipId: number): Observable<void> {
  return this.http.delete<void>(
    `${this.apiUrl}/${projectId}/members/${membershipId}/`
  );
}

/**
 * Répond (accepte/refuse) à une invitation reçue.
 * POST /api/projects/{id}/members/{membershipId}/respond/
 */
respondInvitation(
  projectId: number,
  membershipId: number,
  actionType: 'accept' | 'decline'
): Observable<ProjectMembership> {
  return this.http.post<ProjectMembership>(
    `${this.apiUrl}/${projectId}/members/${membershipId}/respond/`,
    { action: actionType }
  );
}

/**
 * Invitations PENDING adressées à l'utilisateur courant, tous projets confondus.
 * GET /api/projects/invitations/pending/
 */
getPendingInvitations(): Observable<ProjectMembership[]> {
  return this.http.get<ProjectMembership[]>(`${this.apiUrl}/invitations/pending/`);
}

// ==============================================================
// COMPÉTENCES REQUISES ET SUGGESTION DE MEMBRES
// ==============================================================

/**
 * Liste les compétences requises d'un projet.
 * GET /api/projects/{id}/required-skills/
 */
getRequiredSkills(projectId: number): Observable<ProjectRequiredSkill[]> {
  return this.http.get<ProjectRequiredSkill[]>(`${this.apiUrl}/${projectId}/required-skills/`);
}

/**
 * Ajoute (ou met à jour) une compétence requise sur un projet.
 * POST /api/projects/{id}/required-skills/
 */
addRequiredSkill(
  projectId: number,
  payload: { skill_id: number; min_level: string; priority: string }
): Observable<ProjectRequiredSkill> {
  return this.http.post<ProjectRequiredSkill>(
    `${this.apiUrl}/${projectId}/required-skills/`,
    payload
  );
}

/**
 * Retire une compétence requise d'un projet.
 * DELETE /api/projects/{id}/required-skills/{skillId}/
 */
removeRequiredSkill(projectId: number, skillId: number): Observable<void> {
  return this.http.delete<void>(
    `${this.apiUrl}/${projectId}/required-skills/${skillId}/`
  );
}

/**
 * Membres de l'organisation suggérés pour ce projet, classés par
 * pertinence vis-à-vis des compétences requises.
 * GET /api/projects/{id}/suggest-members/
 */
suggestMembers(projectId: number): Observable<MemberSuggestion[]> {
  return this.http.get<MemberSuggestion[]>(`${this.apiUrl}/${projectId}/suggest-members/`);
}
}