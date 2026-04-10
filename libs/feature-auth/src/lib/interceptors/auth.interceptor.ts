import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ConnectionService } from '@shared/resilience';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const connectionService = inject(ConnectionService);

  const PUBLIC_URLS = [
    '/api/auth/register',
    '/api/tipos-identificacion',
    '/api/entidades',
    '/api/health'
  ];

  const isPublic = PUBLIC_URLS.some(url => req.url.includes(url));
  const token = authService.getToken();

  let request = req;
  if (!isPublic && token) {
    request = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        if (!authService.isLoggedIn()) {
          authService.logout();
        } else {
          console.error('[AuthInterceptor] 401 Unauthorized on a valid session. Possible forbidden resource or invalid endpoint mapping.', error.url);
        }
      } else if (error.status === 0 || error.status >= 500) {
        connectionService.notifyError();
      }
      return throwError(() => error);
    })
  );
};
