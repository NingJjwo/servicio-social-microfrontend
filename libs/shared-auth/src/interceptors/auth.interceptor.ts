import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ConnectionService } from '@shared/resilience';
import { catchError, switchMap, throwError } from 'rxjs';

const TOKEN_ENDPOINT = '/protocol/openid-connect/token';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const connectionService = inject(ConnectionService);
  const router = inject(Router);

  const isTokenRequest = req.url.includes(TOKEN_ENDPOINT);

  let request = req;
  if (!isTokenRequest) {
    const token = authService.getToken();
    if (token) {
      request = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }
  }

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (isTokenRequest) {
        return throwError(() => error);
      }

      if (error.status === 401 && authService.getRefreshToken()) {
        return authService.refreshAccessToken().pipe(
          switchMap(newToken =>
            next(
              req.clone({
                setHeaders: {
                  Authorization: `Bearer ${newToken}`
                }
              })
            )
          ),
          catchError(refreshError => {
            authService.clearTokens();
            router.navigate(['/login']);
            return throwError(() => refreshError);
          })
        );
      }

      if (error.status === 401) {
        authService.clearTokens();
        return throwError(() => error);
      }

      if (error.status === 0 || error.status >= 500) {
        connectionService.notifyError();
      }
      return throwError(() => error);
    })
  );
};