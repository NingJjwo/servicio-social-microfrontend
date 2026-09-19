import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ChipModule } from 'primeng/chip';

export const PAGE_CONTENT = {
  brandName: 'ServiSocial',
  logoUrl: 'full-logo.png',
  kicker: 'Servicio Social Estudiantil',
  tagline: 'Gestiona el servicio social con',
  taglineEmphasis: 'propósito.',
  heroSubtitle:
    'Organiza inscripciones, publica cupos y da seguimiento a las horas de servicio desde una sola plataforma institucional.',
  loginTitle: 'Inicia sesión',
  loginSubtitle: 'Accede a tu cuenta institucional.',
  enterButton: 'Ingresar',
  catalogButton: 'Ver catálogo',
  catalogLink: 'Explorar entidades disponibles',
  homeFooter: 'Acceso exclusivo para la comunidad institucional.',
} as const;

export interface RoleGroup {
  label: string;
  dotClass: string;
}

export const ROLE_GROUPS: RoleGroup[] = [
  { label: 'Coordinadores', dotClass: 'bg-[var(--p-primary-coordinador-400)]' },
  { label: 'Estudiantes', dotClass: 'bg-[var(--p-primary-estudiante-400)]' },
  { label: 'Entidades', dotClass: 'bg-[var(--p-primary-entidad-400)]' },
];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, ButtonModule, ChipModule],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  protected readonly content = PAGE_CONTENT;
  protected readonly roleGroups = ROLE_GROUPS;

  constructor(private readonly router: Router) {}

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToCatalog(): void {
    this.router.navigate(['/catalogo-entidades']);
  }
}