import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { firstHeldHome } from '../role-home';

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

    const home = firstHeldHome(roles);
    return router.createUrlTree(home ? [home] : ['/login']);
  };
}
