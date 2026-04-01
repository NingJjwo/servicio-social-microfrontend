import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';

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

  constructor(private route: ActivatedRoute, private router: Router) { }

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

    setTimeout(() => {
      const targetRole = this.roleContext() || 'estudiante';
      this.router.navigate(['/', targetRole]);
    }, 1500);
  }
}
