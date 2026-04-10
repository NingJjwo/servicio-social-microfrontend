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
  selector: 'app-navbar-coordinador',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RippleModule, TooltipModule],
  templateUrl: './navbar-coordinador.component.html'
})
export class NavbarCoordinadorComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly navItems: NavItem[] = [
    { label: 'Panel General', icon: 'pi pi-th-large', route: '/coordinador/panel' },
    { label: 'Gestión de Estudiantes', icon: 'pi pi-users', route: '/coordinador/estudiantes' },
  ];

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
