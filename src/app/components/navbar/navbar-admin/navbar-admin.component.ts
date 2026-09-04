import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService, primaryRoleLabel } from 'feature-auth';

@Component({
  selector: 'app-navbar-admin',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar-admin.component.html'
})
export class NavbarAdminComponent {
  private readonly authService = inject(AuthService);

  readonly menuItems = [
    { label: 'Dashboard', icon: 'pi pi-th-large', routerLink: '/admin' },
    { label: 'Usuarios', icon: 'pi pi-users', routerLink: '/admin/usuarios' },
    { label: 'Auditoría', icon: 'pi pi-history', routerLink: '/admin/auditoria' },
    { label: 'Soporte', icon: 'pi pi-headset', routerLink: '/admin/tickets' },
    { label: 'Configuración', icon: 'pi pi-cog', routerLink: '/admin/config' }
  ];

  get userName() {
    return this.authService.currentUser()?.name || 'Usuario';
  }

  get userInitial() {
    return this.userName.charAt(0).toUpperCase();
  }

  get primaryRole() {
    return primaryRoleLabel(this.authService.getUserRoles());
  }

  logout() {
    this.authService.logout();
  }
}
