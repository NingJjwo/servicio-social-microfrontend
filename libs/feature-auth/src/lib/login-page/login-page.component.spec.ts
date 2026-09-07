import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';
import { LoginPageComponent } from './login-page.component';
import { AuthService } from 'shared-auth';

describe('LoginPageComponent (multi-role redirect)', () => {
  let component: LoginPageComponent;
  let authService: {
    login: ReturnType<typeof vi.fn>;
    getUserRoles: ReturnType<typeof vi.fn>;
    clearTokens: ReturnType<typeof vi.fn>;
  };
  let router: { navigateByUrl: ReturnType<typeof vi.fn>; navigate: ReturnType<typeof vi.fn> };
  let messageService: { add: ReturnType<typeof vi.fn> };
  let queryParams$: BehaviorSubject<Record<string, unknown>>;

  function create(params: Record<string, unknown>, roles: string[]) {
    queryParams$ = new BehaviorSubject<Record<string, unknown>>(params);
    authService = {
      login: vi.fn(() => of({} as any)),
      getUserRoles: vi.fn(() => roles),
      clearTokens: vi.fn()
    };
    router = { navigateByUrl: vi.fn(), navigate: vi.fn() };
    messageService = { add: vi.fn() };

    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        { provide: MessageService, useValue: messageService },
        { provide: ActivatedRoute, useValue: { queryParams: queryParams$ } }
      ]
    });
    TestBed.overrideComponent(LoginPageComponent, { remove: { providers: [MessageService] } });

    component = TestBed.createComponent(LoginPageComponent).componentInstance;
    component['email'].set('test@test.com');
    component['password'].set('secret1234');
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('redirects to the chosen coordinator dashboard when user holds Coordinador', async () => {
    create({ role: 'coordinador' }, ['Admin', 'Coordinador']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/coordinador/inicio');
    expect(messageService.add).not.toHaveBeenCalled();
  });

  it('shows an error and sends the user to the login card of the role they hold', async () => {
    create({ role: 'coordinador' }, ['Admin']);
    await component['onSubmit']();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { role: 'admin' } });
    expect(component['errorMessage']()).toBe(
      'Este usuario no tiene el rol de este acceso. Accede desde tu rol correcto.'
    );
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Acceso denegado' })
    );
  });

  it('redirects to the chosen entidad context when the user holds Entidad', async () => {
    create({ role: 'entidad' }, ['Coordinador', 'Entidad']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/entidad/plazas');
    expect(messageService.add).not.toHaveBeenCalled();
  });

  it('shows an error and sends the user to the login card of the role they hold when the chosen role is not held', async () => {
    create({ role: 'entidad' }, ['Coordinador']);
    await component['onSubmit']();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { role: 'coordinador' } });
    expect(messageService.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Acceso denegado' })
    );
  });

  it('redirects single-role Estudiante to /estudiante without warning', async () => {
    create({ role: 'estudiante' }, ['Estudiante']);
    await component['onSubmit']();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/estudiante');
    expect(messageService.add).not.toHaveBeenCalled();
  });

  it('shows a specific message on 401 login failure', async () => {
    create({ role: 'estudiante' }, []);
    authService.login.mockReturnValue(throwError(() => ({ status: 401 })) as any);
    await component['onSubmit']();
    expect(component['errorMessage']()).toBe('Credenciales incorrectas.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
