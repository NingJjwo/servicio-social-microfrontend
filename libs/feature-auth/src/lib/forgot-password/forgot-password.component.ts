import { Component, signal, inject, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { AuthService } from 'shared-auth/services/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AuthShellComponent } from '../components/auth-shell/auth-shell.component';
import { AUTH_SUCCESS_DELAY_MS, AUTH_TOAST_LIFE } from '../utils/auth.constants';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    FormsModule,
    InputTextModule,
    ButtonModule,
    RippleModule,
    RouterLink,
    ToastModule,
    AuthShellComponent
  ],
  providers: [MessageService],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  protected readonly email = signal('');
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
    if (!this.email()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(this.authService.forgotPassword(this.email()));

      this.messageService.add({
        severity: 'success',
        summary: 'Código Enviado',
        detail: 'Si el correo está registrado, recibirás un código de verificación.',
        life: AUTH_TOAST_LIFE,
      });

      this.loading.set(false);

      this.timerId = setTimeout(() => {
        this.router.navigate(['/reset-password']);
      }, AUTH_SUCCESS_DELAY_MS);

    } catch (err: unknown) {
      this.loading.set(false);
      this.errorMessage.set('Hubo un error al procesar tu solicitud. Intenta de nuevo.');
      console.error('Forgot password error', err);
    }
  }
}