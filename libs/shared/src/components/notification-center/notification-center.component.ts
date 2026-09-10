import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  inject,
  signal,
  computed,
  ElementRef,
  HostListener
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { RippleModule } from 'primeng/ripple';
import { NOTIFICATION_CENTER } from '../../notifications/notification-center.token';
import { NotificacionItem, FiltroNotificacion, TipoNotificacion, CategoriaNotificacion } from '../../models/notificaciones/notificacion.model';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    BadgeModule,
    TooltipModule,
    TagModule,
    RippleModule,
    DatePipe
  ],
  templateUrl: './notification-center.component.html',
  styleUrl: './notification-center.component.scss'
})
export class NotificationCenterComponent implements OnInit, OnDestroy {
  @Input() rol: 'Estudiante' | 'Coordinador' | 'Entidad' | 'Admin' = 'Estudiante';

  private readonly notificacionService = inject(NOTIFICATION_CENTER);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef);

  readonly isOpen = signal<boolean>(false);
  readonly filtroActual = this.notificacionService.filtroActivo;
  readonly notificaciones = this.notificacionService.notificacionesFiltradas;
  readonly noLeidasCount = this.notificacionService.noLeidasCount;
  readonly cargando = this.notificacionService.cargando;
  readonly totalNotificaciones = computed(() => this.notificacionService.notificaciones().length);

  private refreshInterval: ReturnType<typeof setInterval> | undefined;

  ngOnInit(): void {
    this.cargar();
    // Auto-refrescar notificaciones periódicamente cada 60 segundos
    this.refreshInterval = setInterval(() => {
      this.cargar();
    }, 60000);
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  cargar(): void {
    this.notificacionService.cargarNotificaciones(this.rol);
  }

  togglePanel(): void {
    this.isOpen.update(v => !v);
    if (this.isOpen()) {
      this.cargar();
    }
  }

  closePanel(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (this.isOpen() && !this.elementRef.nativeElement.contains(event.target)) {
      this.closePanel();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.closePanel();
    }
  }

  setFiltro(filtro: FiltroNotificacion): void {
    this.notificacionService.setFiltro(filtro);
  }

  marcarComoLeida(item: NotificacionItem, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.notificacionService.marcarComoLeida(item.id);
  }

  marcarTodasComoLeidas(): void {
    this.notificacionService.marcarTodasComoLeidas();
  }

  eliminarNotificacion(item: NotificacionItem, event: MouseEvent): void {
    event.stopPropagation();
    this.notificacionService.eliminarNotificacion(item.id);
  }

  ejecutarAccion(item: NotificacionItem): void {
    this.marcarComoLeida(item);
    if (item.rutaAccion) {
      this.closePanel();
      this.router.navigate([item.rutaAccion]);
    }
  }

  getRoleColorClasses(): {
    hoverText: string;
    badgeBg: string;
    activeTab: string;
    btnAction: string;
  } {
    switch (this.rol) {
      case 'Coordinador':
        return {
          hoverText: 'hover:text-[var(--p-coordinator-primary)]',
          badgeBg: 'bg-indigo-600',
          activeTab: 'bg-indigo-600 text-white shadow-sm',
          btnAction: 'bg-indigo-600 hover:bg-indigo-700 text-white'
        };
      case 'Entidad':
        return {
          hoverText: 'hover:text-[var(--p-primary-entidad-600)]',
          badgeBg: 'bg-teal-600',
          activeTab: 'bg-teal-600 text-white shadow-sm',
          btnAction: 'bg-teal-600 hover:bg-teal-700 text-white'
        };
      case 'Admin':
        return {
          hoverText: 'hover:text-blue-600',
          badgeBg: 'bg-blue-600',
          activeTab: 'bg-blue-600 text-white shadow-sm',
          btnAction: 'bg-blue-600 hover:bg-blue-700 text-white'
        };
      case 'Estudiante':
      default:
        return {
          hoverText: 'hover:text-[var(--p-primary-estudiante-600)]',
          badgeBg: 'bg-purple-600',
          activeTab: 'bg-purple-600 text-white shadow-sm',
          btnAction: 'bg-purple-600 hover:bg-purple-700 text-white'
        };
    }
  }

  getCategoriaIconConfig(item: NotificacionItem): {
    bg: string;
    text: string;
    border: string;
  } {
    switch (item.categoria) {
      case 'exito':
        return {
          bg: 'bg-emerald-50',
          text: 'text-emerald-600',
          border: 'border-emerald-200'
        };
      case 'urgente':
        return {
          bg: 'bg-red-50',
          text: 'text-red-600',
          border: 'border-red-200'
        };
      case 'alerta':
        return {
          bg: 'bg-amber-50',
          text: 'text-amber-600',
          border: 'border-amber-200'
        };
      case 'academico':
        return {
          bg: 'bg-indigo-50',
          text: 'text-indigo-600',
          border: 'border-indigo-200'
        };
      case 'informativo':
      default:
        return {
          bg: 'bg-blue-50',
          text: 'text-blue-600',
          border: 'border-blue-200'
        };
    }
  }
}
