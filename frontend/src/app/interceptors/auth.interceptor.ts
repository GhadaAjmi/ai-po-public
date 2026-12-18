import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  if (
    req.url.includes('/login/') ||
    req.url.includes('/register/')
  ) {
    return next(req);
  }

  const authService = inject(AuthService);
  const token = localStorage.getItem('access');

  if (token && authService.isTokenExpired(token)) {
    authService.forceLogout();
    return throwError(() => new Error('Session expirée'));
  }

  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(req).pipe(
    catchError(err => {
      if (err.status === 401) {
        authService.forceLogout();
      }
      return throwError(() => err);
    })
  );
};
