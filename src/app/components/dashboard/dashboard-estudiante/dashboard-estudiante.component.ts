import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { AuthService } from 'feature-auth';
import { UsuarioService } from '../../../core/services/usuario.service';
import { PostulacionService } from '../../../core/services/postulacion.service';
import { Usuario } from '../../../core/models/usuario.model';
import { Postulacion } from '../../../core/models/postulacion.model';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { TableModule } from 'primeng/table';
import { PaginatorModule } from 'primeng/paginator';
import { TooltipModule } from 'primeng/tooltip';
import { AvatarModule } from 'primeng/avatar';
import { DividerModule } from 'primeng/divider';

export interface Etapa {
  numero: number;
  titulo: string;
  subtitulo: string;
  estado: 'completada' | 'activa' | 'pendiente';
}

export interface Notificacion {
  icono: string;
  texto: string;
  detalle: string;
  activa: boolean;
}

export interface Actividad {
  semana: string;
  fecha: string;
  actividad: string;
  horas: number;
  estado: 'Aprobado' | 'Pendiente' | 'Rechazado';
}

export interface StatProgreso {
  icon: string;
  value: string;
  label: string;
}

@Component({
  selector: 'app-dashboard-estudiante',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    ButtonModule,
    ProgressBarModule,
    TagModule,
    BadgeModule,
    TableModule,
    PaginatorModule,
    TooltipModule,
    AvatarModule,
    DividerModule,
  ],
  templateUrl: './dashboard-estudiante.component.html',
  styleUrl: './dashboard-estudiante.component.scss',
})
export class DashboardEstudianteComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly postulacionService = inject(PostulacionService);

  readonly usuario = signal<Usuario | null>(null);

  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    return usr ? `${usr.nombres} ${usr.apellidos}` : 'Cargando...';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return `${usr.nombres.charAt(0)}${usr.apellidos.charAt(0)}`.toUpperCase();
  });
  readonly horasCompletadas = signal(70);
  readonly horasTotales = signal(80);
  readonly porcentajeCompletado = signal(90);
  readonly etapaActual = computed(() => {
    const ets = this.etapas();
    const indexActiva = ets.findIndex((e) => e.estado === 'activa');
    if (indexActiva !== -1) return indexActiva + 1;
    const indexUltimaCompletada = ets
      .map((e) => e.estado)
      .lastIndexOf('completada');
    if (indexUltimaCompletada !== -1) {
      return Math.min(indexUltimaCompletada + 2, ets.length);
    }
    return 1;
  });
  readonly calificacion = signal(4.5);
  readonly horasRestantes = signal(10);
  readonly notificacionesPendientes = signal(2);

  readonly progresoPorcentaje = computed(
    () => (this.horasCompletadas() / this.horasTotales()) * 100
  );

  readonly statsProgreso = computed<StatProgreso[]>(() => [
    {
      icon: 'pi pi-chart-pie',
      value: `${this.porcentajeCompletado()}%`,
      label: 'Completado',
    },
    {
      icon: 'pi pi-map',
      value: `${this.etapaActual()}`,
      label: 'Etapa actual',
    },
    { icon: 'pi pi-star-fill', value: `${this.calificacion()}`, label: 'Calificación' },
    {
      icon: 'pi pi-clock',
      value: `${this.horasRestantes()}h`,
      label: 'Horas restantes',
    },
  ]);

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).subscribe({
        next: (usr: Usuario) => {
          this.usuario.set(usr);
          this.cargarPostulaciones(ssId);
        },
        error: (err: any) => console.error('Error fetching usuario:', err)
      });
    }
  }

  private cargarPostulaciones(idEstudiante: string): void {
    this.postulacionService.getByEstudiante(idEstudiante).subscribe({
      next: (postulaciones: Postulacion[]) => {
        this.actualizarEtapas(postulaciones);
      },
      error: (err: any) => console.error('Error fetching postulaciones:', err)
    });
  }

  private actualizarEtapas(postulaciones: Postulacion[]): void {
    const defaultEtapas = [...this.etapas()];
    const postulacionAceptada = postulaciones.find(p => p.estado === true);

    // Fase 1: Inscripción y documentos
    if (postulaciones.length === 0) {
      defaultEtapas[0] = {
        ...defaultEtapas[0],
        subtitulo: 'Debes realizar la postulacion a una oferta de servicio social',
        estado: 'activa' // Cambiado de pendiente a activa para resaltar la acción requerida
      };
    } else if (postulacionAceptada) {
      const fecha = postulacionAceptada.fechaAceptado
        ? new Date(postulacionAceptada.fechaAceptado).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
        : 'Pendiente';
      defaultEtapas[0] = {
        ...defaultEtapas[0],
        subtitulo: `Completado · ${fecha}`,
        estado: 'completada'
      };
    } else {
      defaultEtapas[0] = {
        ...defaultEtapas[0],
        subtitulo: 'esperando aceptacion de tu postulacion',
        estado: 'activa'
      };
    }

    // Fase 2: Asignación de entidad
    if (defaultEtapas[0].estado === 'completada' && postulacionAceptada) {
      defaultEtapas[1] = {
        ...defaultEtapas[1],
        subtitulo: postulacionAceptada.idOfertaEntSs,
        estado: 'completada'
      };
    } else if (defaultEtapas[0].estado === 'activa') {
      defaultEtapas[1] = {
        ...defaultEtapas[1],
        subtitulo: 'pendiente',
        estado: 'pendiente'
      };
    }

    // Fase 3: Cumplimiento de horas (Solo resaltar si las anteriores están completas)
    if (defaultEtapas[1].estado === 'completada') {
      defaultEtapas[2] = {
        ...defaultEtapas[2],
        subtitulo: '70/80h · En curso', // Mantenemos el mock por ahora
        estado: 'activa'
      };
    } else {
      defaultEtapas[2] = {
        ...defaultEtapas[2],
        subtitulo: 'pendiente',
        estado: 'pendiente'
      };
    }

    this.etapas.set(defaultEtapas);
  }

  readonly etapas = signal<Etapa[]>([
    {
      numero: 1,
      titulo: 'Inscripción y documentos',
      subtitulo: 'Pendiente',
      estado: 'pendiente',
    },
    {
      numero: 2,
      titulo: 'Asignación de entidad',
      subtitulo: 'Pendiente',
      estado: 'pendiente',
    },
    {
      numero: 3,
      titulo: 'Cumplimiento de horas',
      subtitulo: 'Pendiente',
      estado: 'pendiente',
    },
    {
      numero: 4,
      titulo: 'Evaluación por entidad',
      subtitulo: 'Pendiente',
      estado: 'pendiente',
    },
  ]);

  readonly notificacionesHoy = signal<Notificacion[]>([
    {
      icono: 'pi pi-check-circle',
      texto: 'Policía de infancia confirmó 8h el 12 de febrero',
      detalle: 'Hace 1 hora · 8 horas validadas',
      activa: true,
    },
    {
      icono: 'pi pi-file',
      texto: 'Tu bitácora del 10 de febrero fue aprobada',
      detalle: 'Hace 3h · 7:41 am',
      activa: true,
    },
  ]);

  readonly notificacionesAyer = signal<Notificacion[]>([
    {
      icono: 'pi pi-clock',
      texto: 'Registra tus horas de esta semana',
      detalle: '15 de enero 2026 · Recordatorio semanal',
      activa: false,
    },
    {
      icono: 'pi pi-calendar',
      texto: 'Próxima entrega de informe',
      detalle: '15 de enero 2026 · Coordinadora Br-Q',
      activa: false,
    },
  ]);

  readonly actividades = signal<Actividad[]>([
    {
      semana: 'Semana 22',
      fecha: '14 · Febrero',
      actividad: 'Apoyo de defensa personal comunitario',
      horas: 4,
      estado: 'Aprobado',
    },
    {
      semana: 'Semana 22',
      fecha: '10 · Febrero',
      actividad: 'Taller hábitos saludables',
      horas: 6,
      estado: 'Aprobado',
    },
    {
      semana: 'Semana 20',
      fecha: '22 · Enero',
      actividad: 'Campaña de prevención contra el hurto armado',
      horas: 6,
      estado: 'Pendiente',
    },
  ]);

  readonly tipSemana = signal(
    '"Documentar las actividades con fotos y reflexiones hace que la bitácora sea más detallada, mostrando tu compromiso y enriquecimiento en tu evaluación final."'
  );
  readonly autorTip = signal('–Coordinadora Académica');

  readonly paginaActual = signal(1);
  readonly totalPaginas = signal(68);

  getEstadoSeverity(estado: string): 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast' {
    switch (estado) {
      case 'Aprobado': return 'success';
      case 'Pendiente': return 'warn';
      case 'Rechazado': return 'danger';
      default: return 'info';
    }
  }

  getEtapaIconClass(estado: string): string {
    switch (estado) {
      case 'completada': return 'pi pi-check';
      case 'activa': return 'pi pi-spin pi-spinner';
      default: return '';
    }
  }
}