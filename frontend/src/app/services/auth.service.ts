import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import {
  User,
  AuthResponse,
  RegisterRequest,
  LoginRequest,
  UpdateUser
} from '../models/user.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private api = `${environment.apiUrl}/api/accounts`;
  private expiryWatcherId: ReturnType<typeof setInterval> | null = null;

  constructor(private http: HttpClient, private router: Router) {}

  register(user: RegisterRequest): Observable<User> {
    return this.http.post<User>(
      `${this.api}/register/`,
      user
    );
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.api}/login/`,
      credentials
    );
  }

  getProfile(): Observable<User> {
    return this.http.get<User>(
      `${this.api}/profile/`
    );
  }

  updateProfile(user: UpdateUser): Observable<User> {
    return this.http.put<User>(
      `${this.api}/profile/update/`,
      user
    );
  }

  logout(refresh: string): Observable<any> {
    return this.http.post(
      `${this.api}/logout/`,
      { refresh }
    );
  }

  /**
   * Confirme l'adresse email à partir du lien reçu par email.
   * GET /api/accounts/verify-email/{uidb64}/{token}/
   */
  verifyEmail(uidb64: string, token: string): Observable<{ detail: string }> {
    return this.http.get<{ detail: string }>(
      `${this.api}/verify-email/${uidb64}/${token}/`
    );
  }

  /**
   * Renvoie l'email de vérification si le compte n'est pas encore activé.
   * POST /api/accounts/resend-verification/
   */
  resendVerification(email: string): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>(
      `${this.api}/resend-verification/`,
      { email }
    );
  }

  /**
   * Ajoute un membre à l'organisation de l'admin connecté (réservé
   * aux ADMIN côté backend). Le membre reçoit un email pour définir
   * son propre mot de passe.
   * POST /api/accounts/add-member/
   */
  addMember(member: {
    email: string;
    first_name: string;
    last_name: string;
    role: string;
  }): Observable<User> {
    return this.http.post<User>(`${this.api}/add-member/`, member);
  }

  /**
   * Définit le mot de passe initial d'un compte ajouté par un admin,
   * et l'active.
   * POST /api/accounts/set-password/{uidb64}/{token}/
   */
  setPassword(
    uidb64: string,
    token: string,
    password: string,
    confirmPassword: string
  ): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>(
      `${this.api}/set-password/${uidb64}/${token}/`,
      { password, confirm_password: confirmPassword }
    );
  }

  private decodeToken(token: string): { exp?: number } | null {
    try {
      const payload = token.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(normalized));
    } catch {
      return null;
    }
  }

  isTokenExpired(token: string | null): boolean {
    if (!token) return true;

    const payload = this.decodeToken(token);
    if (!payload?.exp) return true;

    return Date.now() >= payload.exp * 1000;
  }

  isLoggedIn(): boolean {
    return !this.isTokenExpired(localStorage.getItem('access'));
  }

  clearSession(): void {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    localStorage.removeItem('user');
    localStorage.removeItem('organization_name');
  }

  forceLogout(): void {
    this.clearSession();
    this.router.navigate(['/']);
  }

  startExpiryWatcher(intervalMs = 30000): void {
    if (this.expiryWatcherId) return;

    this.expiryWatcherId = setInterval(() => {
      const token = localStorage.getItem('access');
      if (token && this.isTokenExpired(token)) {
        this.forceLogout();
      }
    }, intervalMs);
  }
}