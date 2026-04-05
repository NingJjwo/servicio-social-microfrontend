import { Component, signal, inject, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { firstValueFrom } from 'rxjs';
import { AuthService } from 'feature-auth';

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
    RouterLink
  ],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly loading = signal(false);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly errorMessage = signal<string | null>(null);

  private readonly params = toSignal(this.route.queryParams);
  protected readonly roleContext = computed(() => this.params()?.['role'] || null);

  protected readonly logoUrl = signal('full-logo.png');
  protected readonly appName = signal('ServiSocial');

  // URL de registro dinámica basada en el rol actual (Elite Pattern)
  protected readonly registerUrl = computed(() => `/register/${this.roleContext() || 'estudiante'}`);

  async onSubmit(): Promise<void> {
    if (!this.email() || !this.password()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(this.authService.login(this.email(), this.password()));
      
      this.loading.set(false);
      const targetRole = this.roleContext() || 'estudiante';
      this.router.navigate(['/', targetRole]);
    } catch (err) {
      this.loading.set(false);
      this.errorMessage.set('Credenciales incorrectas o error en autenticación.');
      console.error('Login error', err);
    }
  }
}
