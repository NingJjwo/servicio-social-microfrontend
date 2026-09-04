import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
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
export class NavbarCoordinadorComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  get primaryRole() {
    return primaryRoleLabel(this.authService.getUserRoles());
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

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
