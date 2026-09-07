import { Component, signal, inject, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from 'shared-auth/services/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import {
  homeForRole,
  firstHeldRole,
  slugForRole,
  holdsContextRole,
  contextRoleOf,
} from 'shared-auth/role-home';
import type { RoleName } from 'shared-auth/role-home';
import { AuthShellComponent, type AuthShellAccent } from '../components/auth-shell/auth-shell.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    FormsModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    RippleModule,
    RouterLink,
    ToastModule,
    AuthShellComponent
  ],
  providers: [MessageService],
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  protected readonly loading = signal(false);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  private readonly params = toSignal(this.route.queryParams);

  protected readonly roleContext = computed(() => (this.params()?.['role'] as string | undefined) || 'estudiante');

  protected readonly accent = computed<AuthShellAccent>(() =>
    this.roleContext() === 'coordinador' ? 'purple' : this.roleContext() === 'entidad' ? 'teal' : 'blue'
  );

  protected readonly iconClass = computed(() => {
    const context = this.roleContext();
    if (context === 'estudiante') return 'pi-user';
    if (context === 'coordinador') return 'pi-id-card';
    if (context === 'entidad') return 'pi-building';
    return '';
  });


  async onSubmit(): Promise<void> {
    if (!this.email() || !this.password()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(this.authService.login(this.email(), this.password()));

      this.loading.set(false);
      const roles = this.authService.getUserRoles();

      if (!this.matchesContextRoles(roles)) {
        this.errorMessage.set(this.resolveRoleMismatchError());
        this.messageService.add({
          severity: 'error',
          summary: 'Acceso denegado',
          detail: 'No tienes el rol necesario para acceder desde este acceso.'
        });
        const heldRole = firstHeldRole(roles);
        const slug = heldRole ? slugForRole(heldRole) : 'estudiante';
        this.router.navigate(['/login'], { queryParams: { role: slug } });
        return;
      }

      const path = this.resolveHomePath(roles);
      this.router.navigateByUrl(path);
    } catch (err: unknown) {
      this.loading.set(false);
      this.errorMessage.set(this.resolveLoginError(err));
      console.error('Login error', err);
    }
  }

  private resolveHomePath(roles: string[]): string {
    const path: RoleName = contextRoleOf(this.roleContext()) ?? 'Estudiante';
    return homeForRole(path);
  }

  private matchesContextRoles(roles: string[]): boolean {
    return holdsContextRole(roles, this.roleContext());
  }

  private resolveRoleMismatchError(): string {
    return 'Este usuario no tiene el rol de este acceso. Accede desde tu rol correcto.';
  }

  private resolveLoginError(err: unknown): string {
    if (!(err instanceof HttpErrorResponse)) {
      return 'Error al iniciar sesión. Inténtalo de nuevo.';
    }
    return err.status === 401
      ? 'Credenciales incorrectas.'
      : err.error?.mensaje || err.error?.message || 'Error al iniciar sesión. Inténtalo de nuevo.';
  }
}
