import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { AuthService } from 'feature-auth';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Usuario } from '../../../core/models/usuario.model';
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
  readonly etapaActual = signal(3);
  readonly calificacion = signal(4.5);
  readonly horasRestantes = signal(10);
  readonly notificacionesPendientes = signal(2);

  readonly progresoPorcentaje = computed(
    () => (this.horasCompletadas() / this.horasTotales()) * 100
  );

  readonly statsProgreso = signal<StatProgreso[]>([
    { icon: 'pi pi-chart-pie', value: '90%', label: 'Completado' },
    { icon: 'pi pi-map', value: '3', label: 'Etapa actual' },
    { icon: 'pi pi-star-fill', value: '4.5', label: 'Calificación' },
    { icon: 'pi pi-clock', value: '10h', label: 'Horas restantes' },
  ]);

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    console.log('Token decodificado:', tokenPayload);
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ssId = (tokenPayload as any)?.['ss-id'];
    
    if (ssId) {
      this.usuarioService.getUsuario(ssId).subscribe({
        next: (usr: Usuario) => {
          this.usuario.set(usr);
        },
        error: (err: any) => console.error('Error fetching usuario:', err)
      });
    }
  }

  readonly etapas = signal<Etapa[]>([
    {
      numero: 1,
      titulo: 'Inscripción y documentos',
      subtitulo: 'Completado · 10 Feb 2026',
      estado: 'completada',
    },
    {
      numero: 2,
      titulo: 'Asignación de entidad',
      subtitulo: 'Policía de infancia',
      estado: 'completada',
    },
    {
      numero: 3,
      titulo: 'Cumplimiento de horas',
      subtitulo: '70/80h · En curso',
      estado: 'activa',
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