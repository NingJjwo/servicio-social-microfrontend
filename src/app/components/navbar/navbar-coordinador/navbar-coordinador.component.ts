import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from 'feature-auth';
import { UsuarioService } from '@services/usuario.service';
import { Usuario } from '@models/usuario.model';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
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
  imports: [
    CommonModule, 
    IconFieldModule, 
    InputIconModule, 
    InputTextModule,
    BadgeModule,
    AvatarModule,
    TooltipModule
  ],
  templateUrl: './navbar-coordinador.component.html',
  styleUrl: './navbar-coordinador.component.scss'
})
export class NavbarCoordinadorComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);

  readonly usuario = signal<Usuario | null>(null);

  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    return usr ? `${usr.nombres} ${usr.apellidos}` : 'Coordinador';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return 'C';
    return `${usr.nombres.charAt(0)}${usr.apellidos.charAt(0)}`.toUpperCase();
  });

  readonly notificaciones = signal(3);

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

  logout() {
    this.authService.logout();
    this.router.navigate(['/login'], { queryParams: { role: 'coordinador' } });
  imports: [CommonModule, RouterLink, RouterLinkActive, RippleModule, TooltipModule],
  templateUrl: './navbar-coordinador.component.html'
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
