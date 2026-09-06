import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService, primaryRoleLabel } from 'shared-auth';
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
export class NavbarEntidadComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly primaryRole = 'Entidad';

  readonly navItems: NavItem[] = [
    { label: 'Gestión de Plazas', icon: 'pi pi-briefcase', route: '/entidad/plazas' },
  ];

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
