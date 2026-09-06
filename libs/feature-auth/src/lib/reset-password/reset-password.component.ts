import { Component, signal, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { AuthService } from 'shared-auth/services/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-reset-password',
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
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly location = inject(Location);
  private readonly messageService = inject(MessageService);

  protected readonly loading = signal(false);
  protected readonly token = signal('');
  protected readonly newPassword = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly logoUrl = signal('full-logo.png');
  protected readonly appName = signal('ServiSocial');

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
        life: 3000
      });

      this.loading.set(false);

      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);

    } catch (err: any) {
      this.loading.set(false);
      this.errorMessage.set(err.error?.message || 'Código inválido o error al restablecer contraseña.');
      console.error('Reset password error', err);
    }
  }

  goBack() {
    this.location.back();
  }
}
