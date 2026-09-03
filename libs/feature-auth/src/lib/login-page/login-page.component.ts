import { Component, signal, inject, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import {
  homeForRole,
  firstHeldRole,
  slugForRole,
  holdsContextRole,
  contextRoleOf,
} from '../role-home';
import type { RoleName } from '../role-home';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    RippleModule,
    RouterLink,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly location = inject(Location);
  private readonly messageService = inject(MessageService);

  protected readonly loading = signal(false);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  private readonly params = toSignal(this.route.queryParams);

  protected readonly roleContext = computed(() => (this.params()?.['role'] as any) || 'estudiante');

  protected readonly logoUrl = signal('full-logo.png');
  protected readonly appName = signal('ServiSocial');

  protected readonly registerUrl = computed(() => {
    const role = this.roleContext();
    if (role === 'admin') return null;
    const target = role === 'coordinador' ? 'colegio' : role;
    return `/register/${target}`;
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
    } catch (err: any) {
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

  private resolveLoginError(err: any): string {
    return err?.status === 401
      ? 'Credenciales incorrectas.'
      : err?.error?.mensaje || err?.error?.message || 'Error al iniciar sesión. Inténtalo de nuevo.';
  }

  goBack() {
    this.location.back();
  }
}
