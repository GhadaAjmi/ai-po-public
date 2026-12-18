import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [

    // ---------------------  layout ---------------------
  {
    path: 'project',
    loadChildren: () =>
      import('./project/project.module').then(m => m.ProjectModule)
  },


    // ---------------------  layout ---------------------
  {
    path: '',
    loadChildren: () =>
      import('./layout/layout.module').then(m => m.LayoutModule)
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/dashboard.component')
        .then(c => c.DashboardComponent)
  }
,

  {
    path: 'verify-email/:uidb64/:token',
    loadComponent: () =>
      import('./auth/verify-email/verify-email.component')
        .then(c => c.VerifyEmailComponent)
  },

  {
    path: 'set-password/:uidb64/:token',
    loadComponent: () =>
      import('./auth/set-password/set-password.component')
        .then(c => c.SetPasswordComponent)
  },

  {
    path: 'add-member',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./auth/add-member/add-member.component')
        .then(c => c.AddMemberComponent)
  },

  {
    path: 'admin-console',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./auth/admin-console/admin-console.component')
        .then(c => c.AdminConsoleComponent)
  },

  { path: '**', redirectTo: '' }







];
