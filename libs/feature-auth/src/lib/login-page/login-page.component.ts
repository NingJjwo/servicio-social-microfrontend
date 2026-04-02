import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { AuthService } from '../services/auth.service';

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
  ],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent implements OnInit {
  protected loading = signal(false);
  protected email = signal('');
  protected password = signal('');
  protected roleContext = signal<string | null>(null);
  protected errorMessage = signal<string | null>(null);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['role']) {
        this.roleContext.set(params['role']);
      }
    });
  }

  onSubmit(): void {
    if (!this.email() || !this.password()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.email(), this.password()).subscribe({
      next: () => {
        this.loading.set(false);
        const targetRole = this.roleContext() || 'estudiante';
        this.router.navigate(['/', targetRole]);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set('Credenciales incorrectas o error en autenticación.');
        console.error('Login error', err);
      }
    });
  }
}
