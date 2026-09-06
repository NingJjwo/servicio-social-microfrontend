import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  let router: Router;
  let authService: { isLoggedIn: ReturnType<typeof vi.fn>; getUserRoles: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authService = {
      isLoggedIn: vi.fn(),
      getUserRoles: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authService },
        {
          provide: Router,
          useValue: {
            createUrlTree: vi.fn((commands: unknown[]) => ({ isUrlTree: true, commands }))
          }
        }
      ]
    });

    router = TestBed.inject(Router);
  });

  it('redirects to /login when not logged in', () => {
    authService.isLoggedIn.mockReturnValue(false);
    const result = TestBed.runInInjectionContext(() => roleGuard(['Admin'])({} as any, {} as any));
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
    expect(result).toEqual({ isUrlTree: true, commands: ['/login'] });
  });

  it('allows access when the user has an allowed role', () => {
    authService.isLoggedIn.mockReturnValue(true);
    authService.getUserRoles.mockReturnValue(['Coordinador', 'Admin']);
    const result = TestBed.runInInjectionContext(() =>
      roleGuard(['Coordinador', 'Admin'])({} as any, {} as any)
    );
    expect(result).toBe(true);
  });

  it('redirects to the first held-role home when denied', () => {
    authService.isLoggedIn.mockReturnValue(true);
    authService.getUserRoles.mockReturnValue(['Admin']);
    const result = TestBed.runInInjectionContext(() => roleGuard(['Entidad'])({} as any, {} as any));
    expect(router.createUrlTree).toHaveBeenCalledWith(['/admin']);
    expect(result).toEqual({ isUrlTree: true, commands: ['/admin'] });
  });

  it('redirects to /login when no role matches a home', () => {
    authService.isLoggedIn.mockReturnValue(true);
    authService.getUserRoles.mockReturnValue(['unknown-role']);
    const result = TestBed.runInInjectionContext(() => roleGuard(['Entidad'])({} as any, {} as any));
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
  });
});
