import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from 'feature-auth';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: string;
}

@Component({
  selector: 'app-navbar-entidad',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RippleModule, TooltipModule],
  templateUrl: './navbar-entidad.component.html'
})
export class NavbarEntidadComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly navItems: NavItem[] = [
    { label: 'Gestión de Plazas', icon: 'pi pi-briefcase', route: '/entidad/plazas' },
  ];

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
