import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  const PUBLIC_URLS = [
    '/api/auth/register',
    '/api/tipos-identificacion',
    '/api/entidades'
  ];

  const isPublic = PUBLIC_URLS.some(url => req.url.includes(url));
  const token = authService.getToken();

  if (!isPublic && token) {
    const cloned = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(cloned);
  }

  return next(req);
};
