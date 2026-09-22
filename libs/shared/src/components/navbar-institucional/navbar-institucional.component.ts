import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from 'shared-auth';
import { UsuarioService } from '../../services/usuarios/usuario.service';
import { Usuario } from '../../models/usuarios/usuario.model';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { NotificationCenterComponent } from '../notification-center/notification-center.component';

@Component({
  selector: 'app-navbar-institucional',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RippleModule,
    TooltipModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    NotificationCenterComponent
  ],
  templateUrl: './navbar-institucional.component.html',
  styleUrl: './navbar-institucional.component.scss'
})
export class NavbarInstitucionalComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly primaryRole = 'Estudiante';
  readonly isUserLoggedIn = computed(() => !!this.authService.currentUser());
  readonly mobileMenuOpen = signal(false);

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
        error: (err: unknown) => console.error('Error fetching usuario in Navbar:', err)
      });
    }
  }

  toggleMobileMenu() {
    this.mobileMenuOpen.update(v => !v);
  }

  closeMobileMenu() {
    this.mobileMenuOpen.set(false);
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
