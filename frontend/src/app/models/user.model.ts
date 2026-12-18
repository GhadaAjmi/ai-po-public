export interface User {

  id: number;

  email: string;

  username: string;

  first_name: string;

  last_name: string;

  full_name: string;

  role: string;

  avatar: string | null;

  created_at: string |null;

  updated_at: string | null;
  organization: string | null;

}

// PO et ADMIN pilotent l'execution des projets (lancer une phase du
// pipeline IA, valider une run, valider un test UAT) ; DEV et SM
// consultent uniquement -- doit rester coherent avec
// apps.accounts.permissions.PROJECT_MANAGER_ROLES cote backend.
export function isProjectManagerRole(role: string | undefined | null): boolean {
  return role === 'ADMIN' || role === 'PO';
}

export function currentUserCanManageProjects(): boolean {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return false;
    const user = JSON.parse(raw) as { role?: string };
    return isProjectManagerRole(user.role);
  } catch {
    return false;
  }
}


export interface AuthResponse {

  user: User;

  access: string;

  refresh: string;
 organization_name: string | null;


}
export interface UserMinimal {

  id: number;
  email: string;
  username: string;
  full_name: string;
  avatar?: string;

}

export interface RegisterRequest {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  confirm_password: string;
  organization_name: string;
}

export interface LoginRequest {

  email: string;

  password: string;

}
export interface UpdateUser {

  first_name: string;

  last_name: string;

  role: string;

  avatar?: File;

}