import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { NavbarEstudianteComponent } from '../../navbar/navbar-estudiante/navbar-estudiante.component';
import { AuthService, JwtPayload } from 'feature-auth';
import { UsuarioService } from '@services/usuario.service';
import { PostulacionService } from '@services/postulacion.service';
import { Usuario } from '@models/usuario.model';
import { Postulacion } from '@models/postulacion.model';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { TableModule } from 'primeng/table';
import { PaginatorModule } from 'primeng/paginator';
import { TooltipModule } from 'primeng/tooltip';
import { AvatarModule } from 'primeng/avatar';
import { DividerModule } from 'primeng/divider';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { ActividadEstudianteService } from '@services/actividad-estudiante.service';
import { ActividadEstudiante } from '@models/actividad-estudiante.model';
import { ActividadService } from '@services/actividad.service';
import { Actividad } from '@models/actividad.model';
import { ModalRegistroActividadComponent } from './modal-registro-actividad/modal-registro-actividad.component';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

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
    NavbarEstudianteComponent,
    DynamicDialogModule,
    ToastModule
  ],
  providers: [DialogService, MessageService],
  templateUrl: './dashboard-estudiante.component.html',
  styleUrl: './dashboard-estudiante.component.scss',
})
export class DashboardEstudianteComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly actividadService = inject(ActividadService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);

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

  readonly postulaciones = signal<Postulacion[]>([]);
  readonly misActividades = signal<ActividadEstudiante[]>([]);
  readonly actividadesOferta = signal<Actividad[]>([]);

  readonly horasCompletadas = computed(() =>
    this.misActividades()
      .filter((a) => a.asistencia)
      .reduce((acc, a) => acc + a.valorHoras, 0)
  );

  readonly horasPendientes = computed(() =>
    this.misActividades()
      .filter((a) => !a.asistencia)
      .reduce((acc, a) => acc + a.valorHoras, 0)
  );

  readonly horasTotales = signal(80);

  readonly porcentajeCompletado = computed(() =>
    (this.horasCompletadas() / this.horasTotales()) * 100
  );

  readonly porcentajePendiente = computed(() =>
    (this.horasPendientes() / this.horasTotales()) * 100
  );

  readonly horasRestantes = computed(() =>
    Math.max(0, this.horasTotales() - this.horasCompletadas())
  );

  readonly postulacionAceptada = computed(() =>
    this.postulaciones().find(p => p.estado === true)
  );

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
  readonly calificacion = computed(() => {
    const calificadas = this.misActividades().filter(
      (a) => a.asistencia && a.calificacion !== null
    );
    if (calificadas.length === 0) return '-';
    const sum = calificadas.reduce((acc, a) => acc + a.calificacion, 0);
    return (sum / calificadas.length).toFixed(1);
  });

  readonly notificacionesPendientes = signal(2);

  readonly progresoPorcentaje = computed(
    () => ((this.horasCompletadas() + this.horasPendientes()) / this.horasTotales()) * 100
  );

  readonly progresoRealPorcentaje = computed(
    () => (this.horasCompletadas() / this.horasTotales()) * 100
  );

  readonly statsProgreso = computed<StatProgreso[]>(() => [
    {
      icon: 'pi pi-chart-pie',
      value: `${this.porcentajeCompletado().toFixed(0)}%`,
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
    const tokenPayload = this.authService.currentUser() as JwtPayload | null;
    const ssId = tokenPayload?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).subscribe({
        next: (usr: Usuario) => {
          this.usuario.set(usr);
          this.cargarPostulaciones(ssId);
          this.cargarMisActividades(ssId);
        },
        error: (err: any) => console.error('Error fetching usuario:', err)
      });
    }
  }

  private cargarMisActividades(idEstudiante: string): void {
    this.actividadEstudianteService.getByIdEstudiante(idEstudiante).subscribe({
      next: (actividades) => this.misActividades.set(actividades),
      error: (err) => console.error('Error fetching mis actividades:', err)
    });
  }

  abrirModalRegistro(): void {
    const postulacion = this.postulacionAceptada();
    if (!postulacion) return;

    const ref = this.dialogService.open(ModalRegistroActividadComponent, {
      header: 'Registro de Horas',
      width: '550px',
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      data: {
        postulacion: postulacion,
        misActividades: this.misActividades // Pass the signal itself as requested
      },
      breakpoints: {
        '960px': '75vw',
        '640px': '90vw'
      }
    });

    ref?.onClose.subscribe((result) => {
      if (result) {
        const tokenPayload = this.authService.currentUser();
        const ssId = (tokenPayload as any)?.['ss-id'];
        if (ssId) {
          this.cargarMisActividades(ssId);
        }
      }
    });
  }

  private cargarPostulaciones(idEstudiante: string): void {
    this.postulacionService.getByEstudiante(idEstudiante).subscribe({
      next: (postulaciones: Postulacion[]) => {
        console.log('Postulaciones fetched:', postulaciones);
        this.postulaciones.set(postulaciones);
        const aceptada = postulaciones.find((p) => p.estado === true);
        console.log('Accepted postulation:', aceptada);
        if (aceptada?.idOfertaEntSs) {
          console.log('Fetching activities for offer:', aceptada.idOfertaEntSs);
          this.actividadService
            .getByIdOferta(aceptada.idOfertaEntSs)
            .subscribe((acts) => {
              console.log('Activities fetched:', acts);
              this.actividadesOferta.set(acts);
            });
        } else {
          console.log('No accepted postulation or missing idOfertaEntSs');
        }
      },
      error: (err: any) => console.error('Error fetching postulaciones:', err),
    });
  }

  readonly tablaActividades = computed(() => {
    const offerActs = this.actividadesOferta();
    const myActs = this.misActividades();
    const postulacion = this.postulacionAceptada();

    if (!postulacion) {
      console.log('No postulacion aceptada found');
      return [];
    }

    if (offerActs.length === 0) {
      console.log('No activities found for offer:', postulacion.idOfertaEntSs);
    }

    return offerActs.map((act) => {
      const submission = myActs.find((ma) => ma.idActividad === act.id);
      let estado = 'Sin enviar';
      if (submission) {
        estado = submission.asistencia ? 'Aprobado' : 'Pendiente';
      }

      // Semana calculation
      const fechaAceptado = postulacion.fechaAceptado ? new Date(postulacion.fechaAceptado) : new Date();
      const fechaActividad = new Date(act.horaInicio);
      const diffMs = fechaActividad.getTime() - fechaAceptado.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      const semanaNum = Math.max(1, Math.floor(diffDays / 7) + 1);

      return {
        semana: `Semana ${semanaNum}`,
        fecha: act.horaInicio,
        actividad: act.titulo,
        horas: act.valorHoras,
        estado: estado,
      };
    });
  });

  readonly etapas = computed<Etapa[]>(() => {
    const data = this.postulaciones();
    const ets: Etapa[] = [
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
    ];

    const postulacionAceptada = data.find((p) => p.estado === true);

    // Fase 1: Inscripción y documentos
    if (data.length === 0) {
      ets[0].subtitulo = 'Debes realizar la postulacion a una oferta de servicio social';
      ets[0].estado = 'activa';
    } else if (postulacionAceptada) {
      const fecha = postulacionAceptada.fechaAceptado
        ? new Date(postulacionAceptada.fechaAceptado).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
        : 'Pendiente';
      ets[0].subtitulo = `Completado · ${fecha}`;
      ets[0].estado = 'completada';
    } else {
      ets[0].subtitulo = 'esperando aceptacion de tu postulacion';
      ets[0].estado = 'activa';
    }

    // Fase 2: Asignación de entidad
    if (ets[0].estado === 'completada' && postulacionAceptada) {
      ets[1].subtitulo = postulacionAceptada.nombreOferta;
      ets[1].estado = 'completada';
    } else if (ets[0].estado === 'activa') {
      ets[1].subtitulo = 'pendiente';
      ets[1].estado = 'pendiente';
    }

    // Fase 3: Cumplimiento de horas
    if (ets[1].estado === 'completada') {
      ets[2].subtitulo = `${this.horasCompletadas()}/${this.horasTotales()}h · En curso`;
      ets[2].estado = 'activa';
    } else {
      ets[2].subtitulo = 'pendiente';
      ets[2].estado = 'pendiente';
    }

    return ets;
  });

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
      case 'Sin enviar': return 'secondary';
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