import { Component, OnInit, DestroyRef, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService, primaryRoleLabel } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { NotificationCenterComponent } from '@shared/components/notification-center/notification-center.component';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: string;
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
  templateUrl: './navbar-entidad.component.html'
})
export class NavbarEntidadComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = signal<Usuario | null>(null);

  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    return usr ? `${usr.nombres} ${usr.apellidos}` : 'Cargando...';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return `${usr.nombres?.charAt(0) || ''}${usr.apellidos?.charAt(0) || ''}`.toUpperCase();
  });
  readonly primaryRole = 'Entidad';

  readonly navItems: NavItem[] = [
    { label: 'Gestión de Convocatorias', icon: 'pi pi-briefcase', route: '/entidad/plazas' },
  ];

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr: Usuario) => this.usuario.set(usr),
        error: (err: any) => console.error('Error fetching usuario in Navbar Entidad:', err)
      });
    }
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
