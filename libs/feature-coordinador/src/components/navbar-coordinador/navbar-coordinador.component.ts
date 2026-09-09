import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = signal<Usuario | null>(null);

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
    { label: 'Configuración', icon: 'pi pi-cog', route: '/coordinador/configuracion' },
  ];

  ngOnInit(): void {
    const ssId = this.authService.currentUser()?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (usr: Usuario) => this.usuario.set(usr)
      });
    }
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
