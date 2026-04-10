import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { AuthService } from '../services/auth.service';
import { IdleService } from '../services/idle.service';

@Component({
  selector: 'feature-auth-session-timeout',
  standalone: true,
  imports: [CommonModule, ButtonModule, RippleModule],
  templateUrl: './session-timeout.component.html'
})
export class SessionTimeoutComponent {
  private readonly authService = inject(AuthService);
  protected readonly idleService = inject(IdleService);

  handleFinalLogout(): void {
    this.idleService.isTimedOut.set(false);
    this.idleService.minutesRemaining.set(null);
    this.authService.logout();
  }
}
