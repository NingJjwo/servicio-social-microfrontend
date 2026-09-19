import { Component, computed, inject, resource, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { lastValueFrom } from 'rxjs';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { NotificationCenterComponent } from '@shared/components/notification-center/notification-center.component';

interface NavItem {
  label: string;
  icon: string;
  route: string;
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
  templateUrl: './navbar-coordinador.component.html',
  styleUrl: './navbar-coordinador.component.scss'
})
export class NavbarCoordinadorComponent {
  readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);

  readonly usuarioResource = resource({
    params: () => this.authService.currentUser()?.['ss-id'],
    loader: ({ params }) => {
      if (!params) return Promise.resolve(null);
      return lastValueFrom(this.usuarioService.getUsuario(params));
    }
  });

  readonly usuario = computed(() => this.usuarioResource.value() ?? null);
  readonly mobileMenuOpen = signal(false);

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return `${usr.nombres?.charAt(0) || ''}${usr.apellidos?.charAt(0) || ''}`.toUpperCase();
  });

  readonly navItems: NavItem[] = [
    { label: 'Inicio', icon: 'pi pi-objects-column', route: '/coordinador/inicio' },
    { label: 'Estudiantes', icon: 'pi pi-users', route: '/coordinador/estudiantes' },
    { label: 'Adelanto Horas', icon: 'pi pi-clock', route: '/coordinador/adelanto-horas' },
    { label: 'Convenios', icon: 'pi pi-file-edit', route: '/coordinador/convenios' },
    { label: 'Validación', icon: 'pi pi-shield', route: '/coordinador/validacion-entidades' },
    { label: 'Retroalimentación', icon: 'pi pi-chart-bar', route: '/coordinador/retroalimentacion' },
    { label: 'Anuncios', icon: 'pi pi-megaphone', route: '/coordinador/anuncios' },
    { label: 'Soporte', icon: 'pi pi-headphones', route: '/coordinador/soporte' },
    { label: 'Configuración', icon: 'pi pi-cog', route: '/coordinador/configuracion' },
  ];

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
