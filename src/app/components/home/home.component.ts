import { Component, signal } from '@angular/core';
import { NgClass, CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';

import { RoleCard } from '@models/role-card.model';

export const ROLE_CARDS: RoleCard[] = [
  {
    id: 'coordinador',
    title: 'Coordinador',
    description:
      'Gestionar todos los procesos del servicio social, supervisando estudiantes y generando reportes institucionales',
    route: '/coordinador',
    iconClass: 'pi pi-chart-bar',
    iconBg: 'bg-purple-700',
    buttonClass: 'bg-purple-900 hover:bg-purple-800',
    badgeClass: 'text-purple-300',
  },
  {
    id: 'estudiante',
    title: 'Estudiante',
    description:
      'Inscríbete, explora entidades, registra tus horas y obtén tu certificado de cumplimiento',
    route: '/estudiante',
    iconClass: 'pi pi-book',
    iconBg: 'bg-blue-500',
    buttonClass: 'bg-blue-600 hover:bg-blue-500',
    badgeClass: 'text-blue-300',
  },
  {
    id: 'entidad',
    title: 'Entidad',
    description:
      'Publicar cupos disponibles, validar las horas de servicio y evaluar el desempeño de los estudiantes',
    route: '/entidad',
    iconClass: 'pi pi-briefcase',
    iconBg: 'bg-teal-600',
    buttonClass: 'bg-teal-700 hover:bg-teal-600',
    badgeClass: 'text-teal-300',
  },
];
export const PAGE_CONTENT = {
  appName: 'ServiSocial',
  logoUrl: 'full-logo.png',
  tagline: 'Gestiona el servicio social con',
  taglineEmphasis: 'propósito',
  enterButton: 'Ingresar',
} as const;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RippleModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  protected readonly cards = signal(ROLE_CARDS);
  protected readonly content = signal(PAGE_CONTENT);
  protected readonly hoveredCard = signal<string | null>(null);

  constructor(private readonly router: Router) { }

  navigate(route: string): void {
    const roleId = route.replace(/^\/+/, '');
    this.router.navigate(['/login'], { queryParams: { role: roleId } });
  }

  setHovered(cardId: string | null): void {
    this.hoveredCard.set(cardId);
  }
}
