import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE } from './api.config';
import { VERIFYING_SESSION } from './session-verification.context';
import { AuthService } from './services/auth.service';

export const sessionExpiryInterceptor: HttpInterceptorFn = (request, next) => {
  const authorization = request.headers.get('Authorization');
  if (request.context.get(VERIFYING_SESSION) || !authorization || !request.url.startsWith(`${API_BASE}/`) ||
      request.url === `${API_BASE}/login` || request.url === `${API_BASE}/logout`) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);

  return next(request).pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse && error.status === 401 &&
        auth.expireSession(authorization)) {
      void router.navigate(['/login'], {
        queryParams: { reason: 'session-expired' },
        replaceUrl: true,
      });
    }
    return throwError(() => error);
  }));
};
