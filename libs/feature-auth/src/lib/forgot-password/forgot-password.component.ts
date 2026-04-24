import { Component, signal, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    ButtonModule,
    RippleModule,
    RouterLink,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly location = inject(Location);
  private readonly messageService = inject(MessageService);

  protected readonly loading = signal(false);
  protected readonly email = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly logoUrl = signal('full-logo.png');
  protected readonly appName = signal('ServiSocial');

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
        life: 5000
      });

      this.loading.set(false);
      
      // Wait for the message to be seen before redirecting
      setTimeout(() => {
        this.router.navigate(['/reset-password']);
      }, 2000);

    } catch (err: any) {
      this.loading.set(false);
      this.errorMessage.set('Hubo un error al procesar tu solicitud. Intenta de nuevo.');
      console.error('Forgot password error', err);
    }
  }

  goBack() {
    this.location.back();
  }
}
