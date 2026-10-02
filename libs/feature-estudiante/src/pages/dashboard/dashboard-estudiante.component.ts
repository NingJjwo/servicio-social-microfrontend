import { Component, signal, computed, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { AuthService } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { PostulacionService } from '@services/postulaciones/postulacion.service';
import { CertificadoService } from '@services/certificados/certificado.service';
import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';
import { ActividadService } from '@services/actividades/actividad.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { Postulacion } from '@models/postulaciones/postulacion.model';
import { CertificadoEstado } from '@models/certificados/certificado.model';
import { ActividadEstudiante } from '@models/actividades/actividad-estudiante.model';
import { Actividad as ActividadModel } from '@models/actividades/actividad.model';
import { PrivacyService } from '@services/privacidad/privacy.service';
import { ModalRegistroActividadComponent } from '../../components/modal-registro-actividad/modal-registro-actividad.component';
import { ModalEvaluacionComponent } from '@shared/components/modal-evaluacion/modal-evaluacion.component';
import { EvaluacionService } from '@services/evaluaciones/evaluacion.service';
import { AnuncioService } from '@services/anuncios/anuncio.service';
import { AnuncioResponse } from '@models/anuncios/anuncio.model';
import { generarReporteDatosPDF } from '../../utils/data-report-pdf.util';
import { calcularEtapas, calcularEtapaActual, Etapa } from '../../utils/etapas-calculator.util';
import { switchMap, forkJoin, of } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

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
    ButtonModule,
    TagModule,
    BadgeModule,
    TableModule,
    TooltipModule,
    DynamicDialogModule
  ],
  templateUrl: './dashboard-estudiante.component.html',
  styleUrl: './dashboard-estudiante.component.scss',
})
export class DashboardEstudianteComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly certificadoService = inject(CertificadoService);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly actividadService = inject(ActividadService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);
  private readonly privacyService = inject(PrivacyService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly anuncioService = inject(AnuncioService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);


  readonly usuario = signal<Usuario | null>(null);
  readonly certificadoEstado = signal<CertificadoEstado | null>(null);
  readonly misActividades = signal<ActividadEstudiante[]>([]);
  readonly actividadesOferta = signal<ActividadModel[]>([]);
  readonly yaEvaluado = signal(false);
  readonly anuncios = signal<AnuncioResponse[]>([]);
  readonly ultimaActualizacion = signal<Date | null>(new Date());
  readonly cargandoTablaActividades = signal(false);


  readonly postulacionAceptada = computed(() =>
    this.postulaciones().find((p) => p.estado == true || String(p.estado) === 'true')
  );

  readonly postulacionFinalizada = computed(() => 
    this.postulaciones().find((p) => (p.estado == false || String(p.estado) === 'false') && !p.rechazado && p.fechaAceptado)
  );



  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    return usr ? `${usr.nombres} ${usr.apellidos}` : 'Cargando...';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return `${usr.nombres.charAt(0)}${usr.apellidos.charAt(0)}`.toUpperCase();
  });
  readonly horasCompletadas = computed(() => this.certificadoEstado()?.horasValidadas ?? 0);
  readonly horasTotales = computed(() => this.certificadoEstado()?.horasRequeridas ?? 80);
  readonly porcentajeCompletado = computed(() => this.certificadoEstado()?.porcentaje ?? 0);

  readonly porcentajePendiente = computed(() => {
    const total = this.horasTotales();
    if (total === 0) return 0;
    const pendingHours = this.misActividades()
      .filter(act => !act.asistencia)
      .reduce((acc, act) => acc + (act.valorHoras ?? 0), 0);
    return (pendingHours / total) * 100;
  });

  readonly progresoRealPorcentaje = computed(() => {
    const total = this.horasTotales();
    if (total === 0) return 0;
    return (this.horasCompletadas() / total) * 100;
  });

  readonly postulaciones = signal<Postulacion[]>([]);

  readonly etapaActual = computed(() => calcularEtapaActual(this.etapas()));
  readonly horasRestantes = computed(() => {
    const total = this.horasTotales();
    const done = this.horasCompletadas();
    return Math.max(0, total - done);
  });
  
  readonly calificacion = signal(4.5);
  
  readonly unreadUrgentAnuncio = computed(() => 
    this.anuncios().find(a => a.urgente && !a.leido)
  );

  readonly notificacionesPendientes = computed(() => 
    this.anuncios().filter(a => !a.leido).length
  );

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
    const ssId = (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | undefined;

    if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr: Usuario) => {
          this.usuario.set(usr);
          this.cargarPostulaciones(ssId);
          this.cargarEstadoCertificado();
          this.cargarMisActividades(ssId);
          this.cargarAnuncios();
          this.ultimaActualizacion.set(new Date());
        },
        error: (err) => console.error('Error fetching usuario:', err)
      });
    }
  }

  private cargarEstadoCertificado(): void {
    this.certificadoService.getEstado().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (estado) => this.certificadoEstado.set(estado),
      error: (err) => console.error('Error fetching certificado estado:', err)
    });
  }

  descargarCertificado(): void {
    this.certificadoService.descargarCertificado().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Certificado_Cumplimiento_${this.usuario()?.identificacion}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => console.error('Error descargando certificado:', err)
    });
  }

  private cargarPostulaciones(idEstudiante: string): void {
    this.postulacionService.getByEstudiante(idEstudiante).pipe(
      takeUntilDestroyed(this.destroyRef),
      switchMap(postulaciones => {
        this.postulaciones.set(postulaciones);
        
        const postulacionParaEvaluar = postulaciones.find(
          p => (p.estado === false || String(p.estado) === 'false') && !p.rechazado && p.fechaAceptado
        );
        
        const evaluacion$ = postulacionParaEvaluar
          ? this.evaluacionService.getEvaluaciones(postulacionParaEvaluar.id).pipe(
              takeUntilDestroyed(this.destroyRef)
            )
          : of(null);
        
        const aceptada = postulaciones.find(p => p.estado === true);
        const actividades$ = aceptada?.idOfertaEntSs
          ? this.actividadService.getByIdOferta(aceptada.idOfertaEntSs).pipe(
              takeUntilDestroyed(this.destroyRef)
            )
          : of(null);
        
        return forkJoin({ evaluacion: evaluacion$, actividades: actividades$ });
      })
    ).subscribe({
      next: ({ evaluacion, actividades }) => {
        if (evaluacion) {
          const miEval = evaluacion.data.find(e => e.tipoEvaluador === 'ESTUDIANTE');
          this.yaEvaluado.set(!!miEval);
        }
        if (actividades) {
          this.actividadesOferta.set(actividades);
        }
      },
      error: (err) => console.error('Error fetching postulaciones:', err)
    });
  }

  descargarMisDatos(): void {
    const usuario = this.usuario();
    if (!usuario) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No hay datos de usuario disponibles.' });
      return;
    }

    this.privacyService.getPoliticaActual().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (politica) => {
        generarReporteDatosPDF(usuario, politica, this.tablaActividades());
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Reporte PDF generado correctamente.' });
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener la política actual.' })
    });
  }

  solicitarRectificacion(): void {
    this.messageService.add({ 
      severity: 'info', 
      summary: 'Solicitud enviada', 
      detail: 'Tu solicitud de rectificación ha sido enviada al DPO.' 
    });
    this.privacyService.solicitarAccion('RECTIFICACION', 'El usuario solicita revisar sus datos para rectificación.').pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  solicitarBaja(): void {
    this.confirmationService.confirm({
      message: '¿Estás seguro de que deseas solicitar la eliminación de tu cuenta? Esta acción no se puede deshacer.',
      header: 'Confirmar Eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.messageService.add({ 
          severity: 'warn', 
          summary: 'Solicitud recibida', 
          detail: 'Se ha notificado al responsable de datos sobre tu solicitud de baja.' 
        });
        this.privacyService.solicitarAccion('ELIMINACION', 'El usuario solicita la eliminación de su cuenta y datos.').pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
      }
    });
  }

  private cargarMisActividades(idEstudiante: string): void {
    this.actividadEstudianteService.getByIdEstudiante(idEstudiante).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actividades) => {
        this.misActividades.set(actividades);
        this.ultimaActualizacion.set(new Date());
      },
      error: (err) => console.error('Error fetching mis actividades:', err)
    });
  }

  recargarActividades(): void {
    this.cargandoTablaActividades.set(true);
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | undefined;
    if (!ssId) {
      this.cargandoTablaActividades.set(false);
      return;
    }
    const aceptada = this.postulacionAceptada();
    const actOferta$ = aceptada?.idOfertaEntSs
      ? this.actividadService.getByIdOferta(aceptada.idOfertaEntSs)
      : of([]);
    const misActs$ = this.actividadEstudianteService.getByIdEstudiante(ssId);

    forkJoin({ oferta: actOferta$, mis: misActs$ })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ oferta, mis }) => {
          if (oferta) this.actividadesOferta.set(oferta);
          if (mis) this.misActividades.set(mis);
          this.cargandoTablaActividades.set(false);
          this.ultimaActualizacion.set(new Date());
        },
        error: () => this.cargandoTablaActividades.set(false)
      });
  }

  abrirEvidencia(fileName: string): void {
    if (!fileName) return;
    this.actividadEstudianteService.getArchivo(fileName).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url);
      },
      error: (err) => {
        console.error('Error al abrir archivo de evidencia:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo abrir el archivo de evidencia.'
        });
      }
    });
  }

  abrirModalRegistro(): void {
    const postulacion = this.postulacionAceptada();
    if (!postulacion) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Atención',
        detail: 'Debes tener una postulación aceptada para registrar horas.'
      });
      return;
    }

    const ref = this.dialogService.open(ModalRegistroActividadComponent, {
      header: 'Registro de Horas',
      width: '550px',
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      data: {
        postulacion: postulacion,
        misActividades: this.misActividades
      },
      breakpoints: {
        '960px': '75vw',
        '640px': '90vw'
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result) {
        const tokenPayload = this.authService.currentUser();
        const ssId = (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | undefined;
        if (ssId) {
          this.cargarMisActividades(ssId);
          this.cargarEstadoCertificado();
        }
      }
    });
  }

  abrirModalEvaluacion(): void {
    const postulacion = this.postulacionFinalizada() || this.postulacionAceptada();
    if (!postulacion) return;

    const ref = this.dialogService.open(ModalEvaluacionComponent, {
      header: 'Evalúa tu Servicio Social',
      width: '500px',
      data: {
        tipo: 'estudiante',
        postulacionId: postulacion.id
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((enviado: boolean) => {
      if (enviado) {
        this.yaEvaluado.set(true);
      }
    });
  }


  readonly tablaActividades = computed(() => {
    const offerActs = this.actividadesOferta();
    const myActs = this.misActividades();
    const postulacion = this.postulacionAceptada();

    if (!postulacion) return [];

    return offerActs.map((act) => {
      const submission = myActs.find((ma) => ma.idActividad === act.id);
      let estado = 'Sin enviar';
      if (submission) {
        estado = submission.asistencia ? 'Aprobado' : 'Pendiente';
      }

      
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
        archivoEvidencia: submission?.archivoEvidencia || null,
      };
    });
  });

  readonly etapas = computed<Etapa[]>(() =>
    calcularEtapas(
      this.postulaciones(),
      this.horasCompletadas(),
      this.horasTotales(),
      this.certificadoEstado()?.habilitado ?? false
    )
  );

  private cargarAnuncios(): void {
    this.anuncioService.getAnuncios().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => this.anuncios.set(resp),
      error: (err) => console.error('Error fetching anuncios:', err)
    });
  }

  marcarAnuncioLeido(anuncio: AnuncioResponse): void {
    if (anuncio.leido) return;
    this.anuncioService.marcarComoLeido(anuncio.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.anuncios.update(list => list.map(a => a.id === anuncio.id ? { ...a, leido: true } : a));
      }
    });
  }

  readonly notificacionesHoy = computed<Notificacion[]>(() => {
    const hoy = new Date();
    return this.anuncios()
      .filter(a => {
        const d = new Date(a.fechaPublicacion);
        return d.getDate() === hoy.getDate() && d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear();
      })
      .map(a => ({
        icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle',
        texto: a.titulo,
        detalle: a.contenido,
        activa: !a.leido,
        raw: a
      }));
  });

  readonly notificacionesAyer = computed<Notificacion[]>(() => {
    const hoy = new Date();
    return this.anuncios()
      .filter(a => {
        const d = new Date(a.fechaPublicacion);
        return !(d.getDate() === hoy.getDate() && d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear());
      })
      .map(a => ({
        icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle',
        texto: a.titulo,
        detalle: a.contenido,
        activa: !a.leido,
        raw: a
      }));
  });

  readonly estadoSeverityMap: Record<string, 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast'> = {
    'Aprobado': 'success',
    'Pendiente': 'warn',
    'Rechazado': 'danger',
    'Sin enviar': 'secondary'
  };

  readonly etapaIconMap: Record<string, string> = {
    'completada': 'pi pi-check',
    'activa': 'pi pi-spin pi-spinner'
  };
}