import { Component, signal, inject, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from 'shared-auth/services/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AuthShellComponent } from '../components/auth-shell/auth-shell.component';
import { AUTH_SUCCESS_DELAY_MS, AUTH_TOAST_LIFE } from '../utils/auth.constants';

@Component({
  selector: 'app-reset-password',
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
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  protected readonly token = signal('');
  protected readonly newPassword = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  private timerId?: ReturnType<typeof setTimeout>;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.timerId) {
        clearTimeout(this.timerId);
      }
    });
  }

  async onSubmit(): Promise<void> {
    if (!this.token() || !this.newPassword() || !this.confirmPassword()) return;

    if (this.newPassword() !== this.confirmPassword()) {
      this.errorMessage.set('Las contraseñas no coinciden.');
      return;
    }

    if (this.newPassword().length < 8) {
      this.errorMessage.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(this.authService.resetPassword(this.token(), this.newPassword()));

      this.messageService.add({
        severity: 'success',
        summary: 'Éxito',
        detail: 'Contraseña restablecida exitosamente.',
        life: AUTH_TOAST_LIFE,
      });

      this.loading.set(false);

      this.timerId = setTimeout(() => {
        this.router.navigate(['/login']);
      }, AUTH_SUCCESS_DELAY_MS);

    } catch (err: unknown) {
      this.loading.set(false);
      const detail = err instanceof HttpErrorResponse ? err.error?.message : undefined;
      this.errorMessage.set(detail || 'Código inválido o error al restablecer contraseña.');
      console.error('Reset password error', err);
    }
  }
}