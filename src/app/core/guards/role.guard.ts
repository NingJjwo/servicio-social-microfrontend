import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'feature-auth';

const HOME_BY_ROLE: Array<{ roles: string[]; path: string }> = [
  { roles: ['Admin'], path: '/admin' },
  { roles: ['Coordinador'], path: '/coordinador/inicio' },
  { roles: ['Entidad'], path: '/entidad/plazas' },
  { roles: ['Estudiante'], path: '/estudiante' }
];

export function roleGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }

    const roles = authService.getUserRoles();
    if (roles.some(role => allowedRoles.includes(role))) {
      return true;
    }

    const home = HOME_BY_ROLE.find(entry => entry.roles.some(role => roles.includes(role)));
    return router.createUrlTree(home ? [home.path] : ['/estudiante']);
  };
}