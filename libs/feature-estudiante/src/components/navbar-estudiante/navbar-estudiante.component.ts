import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService, primaryRoleLabel } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { NotificationCenterComponent } from '@shared/components/notification-center/notification-center.component';

@Component({
  selector: 'app-navbar-estudiante',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RippleModule,
    TooltipModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    NotificationCenterComponent
  ],
  templateUrl: './navbar-estudiante.component.html',
  styleUrl: './navbar-estudiante.component.scss'
})
export class NavbarEstudianteComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly primaryRole = 'Estudiante';

  readonly usuario = signal<Usuario | null>(null);

  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    return usr ? `${usr.nombres} ${usr.apellidos}` : 'Cargando...';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return `${usr.nombres.charAt(0)}${usr.apellidos.charAt(0)}`.toUpperCase();
  });

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | undefined;

    if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr: Usuario) => this.usuario.set(usr),
        error: (err: any) => console.error('Error fetching usuario in Navbar:', err)
      });
    }
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
