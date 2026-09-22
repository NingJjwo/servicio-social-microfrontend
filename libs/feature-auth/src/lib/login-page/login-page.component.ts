import { Component, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from 'shared-auth/services/auth.service';
import { firstHeldHome } from 'shared-auth/role-home';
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
    AuthShellComponent,
  ],
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly loading = signal(false);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly accent: AuthShellAccent = 'blue';
  protected readonly iconClass = 'pi-user';
  protected readonly highlights = [
    'Inscripción de convocatorias de entidades',
    'Registro y validación de horas de servicio',
    'Seguimiento institucional del proceso',
  ];

  async onSubmit(): Promise<void> {
    if (!this.email() || !this.password()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(this.authService.login(this.email(), this.password()));

      this.loading.set(false);
      const roles = this.authService.getUserRoles();
      const home = firstHeldHome(roles);

      if (!home) {
        this.authService.clearTokens();
        this.errorMessage.set('Este usuario no tiene un rol asignado. Contacta a tu coordinador.');
        return;
      }

      this.router.navigateByUrl(home);
    } catch (err: unknown) {
      this.loading.set(false);
      this.errorMessage.set(this.resolveLoginError(err));
      console.error('Login error', err);
    }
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