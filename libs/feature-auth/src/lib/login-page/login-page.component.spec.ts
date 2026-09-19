import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { LoginPageComponent } from './login-page.component';
import { AuthService } from 'shared-auth';
import { KeycloakTokenResponse } from 'shared-auth/models/auth.model';

describe('LoginPageComponent (token-role redirect)', () => {
  let component: LoginPageComponent;
  let authService: {
    login: ReturnType<typeof vi.fn>;
    getUserRoles: ReturnType<typeof vi.fn>;
    clearTokens: ReturnType<typeof vi.fn>;
  };
  let router: { navigateByUrl: ReturnType<typeof vi.fn> };

  function create(roles: string[]) {
    authService = {
      login: vi.fn(() => of({} as KeycloakTokenResponse)),
      getUserRoles: vi.fn(() => roles),
      clearTokens: vi.fn()
    };
    router = { navigateByUrl: vi.fn() };

    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router }
      ]
    });

    component = TestBed.createComponent(LoginPageComponent).componentInstance;
    component['email'].set('test@test.com');
    component['password'].set('secret1234');
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('redirects multi-role Admin to the admin home by priority', async () => {
    create(['Admin', 'Coordinador']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin');
    expect(authService.clearTokens).not.toHaveBeenCalled();
  });

  it('redirects to the coordinator dashboard when the user holds Coordinador', async () => {
    create(['Coordinador']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/coordinador/inicio');
  });

  it('redirects to the entidad home when the user holds Entidad', async () => {
    create(['Entidad']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/entidad/plazas');
  });

  it('redirects single-role Estudiante to /estudiante', async () => {
    create(['Estudiante']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/estudiante');
  });

  it('clears tokens and shows an error when the user holds no role', async () => {
    create([]);
    await component['onSubmit']();
    expect(authService.clearTokens).toHaveBeenCalled();
    expect(component['errorMessage']()).toBe(
      'Este usuario no tiene un rol asignado. Contacta a tu coordinador.'
    );
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('shows a specific message on 401 login failure', async () => {
    create([]);
    authService.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    await component['onSubmit']();
    expect(component['errorMessage']()).toBe('Credenciales incorrectas.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});