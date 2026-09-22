import { Component, OnInit, DestroyRef, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { NotificationCenterComponent } from '@shared/components/notification-center/notification-center.component';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-navbar-entidad',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RippleModule,
    TooltipModule,
    NotificationCenterComponent
  ],
  templateUrl: './navbar-entidad.component.html',
  styleUrl: './navbar-entidad.component.scss'
})
export class NavbarEntidadComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = signal<Usuario | null>(null);
  readonly mobileMenuOpen = signal(false);

  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    if (usr) {
      return `${usr.nombres || ''} ${usr.apellidos || ''}`.trim() || 'Usuario';
    }
    return this.authService.currentUser()?.name || 'Cargando...';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) {
      const name = this.authService.currentUser()?.name;
      if (!name) return '';
      const parts = name.trim().split(' ');
      return parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : name.substring(0, 2).toUpperCase();
    }
    return `${usr.nombres?.charAt(0) || ''}${usr.apellidos?.charAt(0) || ''}`.toUpperCase();
  });
  readonly primaryRole = 'Entidad';

  readonly navItems: NavItem[] = [
    { label: 'Gestión de Convocatorias', icon: 'pi pi-briefcase', route: '/entidad/plazas' },
    { label: 'Soporte', icon: 'pi pi-headphones', route: '/entidad/soporte' },
    { label: 'Configuración', icon: 'pi pi-cog', route: '/entidad/configuracion' }
  ];

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = tokenPayload?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr: Usuario) => this.usuario.set(usr),
        error: (err) => console.error('Error fetching usuario in Navbar Entidad:', err)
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
