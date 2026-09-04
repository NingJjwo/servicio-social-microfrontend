import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { UsuarioService } from '@services/usuario.service';
import { Usuario } from '@models/usuario.model';
import { AuthService, primaryRoleLabel } from 'feature-auth';
import { NotificationCenterComponent } from '../../notification-center/notification-center.component';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: string;
}

@Component({
  selector: 'app-navbar-coordinador',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RippleModule,
    TooltipModule,
    NotificationCenterComponent
  ],
  templateUrl: './navbar-coordinador.component.html'
})
export class NavbarCoordinadorComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);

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
  get primaryRole() {
    return 'Coordinador';
  }

  readonly navItems: NavItem[] = [
    { label: 'Inicio', icon: 'pi pi-objects-column', route: '/coordinador/inicio' },
    { label: 'Estudiantes', icon: 'pi pi-users', route: '/coordinador/estudiantes' },
    { label: 'Adelanto Horas', icon: 'pi pi-clock', route: '/coordinador/adelanto-horas' },
    { label: 'Entidades', icon: 'pi pi-building', route: '/coordinador/entidades' },
    { label: 'Convenios', icon: 'pi pi-file-edit', route: '/coordinador/convenios' },
    { label: 'Validación', icon: 'pi pi-shield', route: '/coordinador/validacion-entidades' },
    { label: 'Solicitudes', icon: 'pi pi-inbox', route: '/coordinador/solicitudes' },
    { label: 'Retroalimentación', icon: 'pi pi-chart-bar', route: '/coordinador/retroalimentacion' },
    { label: 'Anuncios', icon: 'pi pi-megaphone', route: '/coordinador/anuncios' },
    { label: 'Configuración', icon: 'pi pi-cog', route: '/coordinador/configuracion' },
  ];

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).subscribe({
        next: (usr: Usuario) => this.usuario.set(usr),
        error: (err: any) => console.error('Error fetching usuario in Navbar Coordinador:', err)
      });
    }
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
