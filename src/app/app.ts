import { Component, inject, effect } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { AuthService, IdleService, JwtPayload, SessionTimeoutComponent } from 'feature-auth';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastModule, SessionTimeoutComponent],
  providers: [MessageService],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly authService = inject(AuthService);
  private readonly idleService = inject(IdleService);
  private readonly messageService = inject(MessageService);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser() as JwtPayload | null;
      if (user) {
        this.idleService.start();
      } else {
        this.idleService.stop();
      }
    });

    this.idleService.warningTriggered$.subscribe((minutes) => {
      if (this.authService.currentUser()) {
        this.messageService.add({
          severity: 'warn',
          summary: 'Sesión por expirar',
          detail: `Tu sesión se cerrará en ${minutes} minutos por inactividad.`,
          life: 15000,
          sticky: false
        });
      }
    });
  }
}
