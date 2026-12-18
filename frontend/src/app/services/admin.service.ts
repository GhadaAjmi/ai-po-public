import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Plan, Subscription, Organization, OrgMember } from '../models/admin.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  private readonly plansUrl = `${environment.apiUrl}/api/plans`;
  private readonly subscriptionsUrl = `${environment.apiUrl}/api/subscriptions`;
  private readonly organizationsUrl = `${environment.apiUrl}/api/organizations`;
  private readonly orgMembersUrl = `${environment.apiUrl}/api/accounts/org-members`;

  constructor(private http: HttpClient) {}

  // =========================
  // Plans (catalogue global)
  // =========================

  getPlans(): Observable<Plan[]> {
    return this.http.get<Plan[]>(`${this.plansUrl}/`);
  }

  createPlan(plan: Partial<Plan>): Observable<Plan> {
    return this.http.post<Plan>(`${this.plansUrl}/`, plan);
  }

  updatePlan(id: number, plan: Partial<Plan>): Observable<Plan> {
    return this.http.patch<Plan>(`${this.plansUrl}/${id}/`, plan);
  }

  deletePlan(id: number): Observable<void> {
    return this.http.delete<void>(`${this.plansUrl}/${id}/`);
  }

  // =========================
  // Abonnement de mon organisation
  // =========================

  getMySubscription(): Observable<Subscription[]> {
    // Toujours filtre a l'organisation de l'utilisateur connecte cote
    // backend -- au plus 1 element dans la liste.
    return this.http.get<Subscription[]>(`${this.subscriptionsUrl}/`);
  }

  updateSubscription(id: number, data: Partial<Subscription>): Observable<Subscription> {
    return this.http.patch<Subscription>(`${this.subscriptionsUrl}/${id}/`, data);
  }

  // =========================
  // Mon organisation
  // =========================

  getMyOrganization(): Observable<Organization[]> {
    return this.http.get<Organization[]>(`${this.organizationsUrl}/`);
  }

  updateOrganization(id: number, data: Partial<Organization>): Observable<Organization> {
    return this.http.patch<Organization>(`${this.organizationsUrl}/${id}/`, data);
  }

  // =========================
  // Membres de l'organisation
  // =========================

  getOrgMembers(): Observable<OrgMember[]> {
    return this.http.get<OrgMember[]>(`${this.orgMembersUrl}/`);
  }

  updateOrgMember(id: number, data: { role?: string; is_active?: boolean }): Observable<OrgMember> {
    return this.http.patch<OrgMember>(`${this.orgMembersUrl}/${id}/`, data);
  }

  deleteOrgMember(id: number): Observable<void> {
    return this.http.delete<void>(`${this.orgMembersUrl}/${id}/`);
  }
}
