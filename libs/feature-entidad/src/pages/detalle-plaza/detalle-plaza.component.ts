import { Component, OnInit, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ToastModule } from 'primeng/toast';
import { SkeletonModule } from 'primeng/skeleton';
import { DividerModule } from 'primeng/divider';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TabsModule } from 'primeng/tabs';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';

import { AsistenciaDiariaComponent } from '../../components/asistencia-diaria/asistencia-diaria.component';

import { ActividadService } from '@services/actividades/actividad.service';
import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';

import { UsuarioService } from '@services/usuarios/usuario.service';
import { OfertaEntidadService } from '@services/ofertas/oferta-entidad.service';
import { EvaluacionService } from '@services/evaluaciones/evaluacion.service';
import { ModalEvaluacionComponent } from '@shared/components/modal-evaluacion/modal-evaluacion.component';
import { openBlob } from '@shared/utils';

import { HORAS_REQUERIDAS } from '../../utils/progreso.utils';

import { CertificadoService } from '@services/certificados/certificado.service';

import { Actividad } from '@models/actividades/actividad.model';
import { ActividadEstudiante } from '@models/actividades/actividad-estudiante.model';

import { Usuario } from '@models/usuarios/usuario.model';
import { OfertaEntidad } from '@models/ofertas/oferta-entidad.model';

import { ModalCalificacionComponent } from '../../components/modal-calificacion/modal-calificacion.component';
import { ModalActividadComponent } from '../../components/modal-actividad/modal-actividad.component';
import { PostulacionService } from '@services/postulaciones/postulacion.service';
import { Postulacion } from '@models/postulaciones/postulacion.model';

export interface RegistroConEstudiante extends ActividadEstudiante {
  usuario?: Usuario;
}

export interface PostulacionConEstudiante extends Postulacion {
  usuario?: Usuario;
  horasCompletadas?: number;
  estadoLabel: string;
  estadoSeverity: 'success' | 'danger' | 'warn' | 'info';
}

@Component({
  selector: 'app-detalle-plaza',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    SelectModule,
    TableModule,
    TagModule,
    TooltipModule,
    ToastModule,
    SkeletonModule,
    DividerModule,
    DynamicDialogModule,
    ConfirmDialogModule,
    TabsModule,
    AsistenciaDiariaComponent
  ],
  providers: [DialogService, MessageService, ConfirmationService],
  templateUrl: './detalle-plaza.component.html'
})
export class DetallePlazaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly actividadService = inject(ActividadService);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly ofertaService = inject(OfertaEntidadService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly certificadoService = inject(CertificadoService);
  private readonly destroyRef = inject(DestroyRef);

  ofertaId = '';

  readonly horasRequeridas = HORAS_REQUERIDAS;

  readonly oferta = signal<OfertaEntidad | null>(null);
  readonly actividades = signal<Actividad[]>([]);
  readonly actividadSeleccionada = signal<Actividad | null>(null);
  readonly vistaActiva = signal<'asistencia' | 'calificaciones' | 'certificados'>('asistencia');

  readonly registros = signal<RegistroConEstudiante[]>([]);
  readonly postulaciones = signal<PostulacionConEstudiante[]>([]);
  readonly evaluacionesEnviadas = signal<Set<string>>(new Set());

  readonly cargandoOferta = signal(true);
  readonly cargandoActividades = signal(true);
  readonly cargandoRegistros = signal(false);
  readonly cargandoPostulaciones = signal(true);
  readonly ultimaActualizacionRegistros = signal<Date | null>(new Date());
  readonly ultimaActualizacionPostulaciones = signal<Date | null>(new Date());

  ngOnInit() {
    this.ofertaId = this.route.snapshot.paramMap.get('ofertaId') ?? '';
    this.cargarOferta();
    this.cargarActividades();
    this.cargarPostulaciones();
  }

  cargarOferta() {
    this.cargandoOferta.set(true);
    this.ofertaService.getById(this.ofertaId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: OfertaEntidad) => { this.oferta.set(data); this.cargandoOferta.set(false); },
      error: () => this.cargandoOferta.set(false)
    });
  }

  cargarActividades(selectId?: string) {
    this.cargandoActividades.set(true);
    this.actividadService.getByIdOferta(this.ofertaId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data: Actividad[]) => {
        this.actividades.set(data);
        this.cargandoActividades.set(false);
        if (selectId) {
          const encontrada = data.find(a => a.id === selectId);
          if (encontrada) {
            this.onActividadChange(encontrada);
          }
        } else if (this.actividadSeleccionada()) {
          const seleccionActual = data.find(a => a.id === this.actividadSeleccionada()?.id);
          if (seleccionActual) {
            this.actividadSeleccionada.set(seleccionActual);
          } else {
            this.actividadSeleccionada.set(null);
            this.registros.set([]);
          }
        }
      },
      error: () => this.cargandoActividades.set(false)
    });
  }

  cargarPostulaciones(): void {
    this.cargandoPostulaciones.set(true);
    this.postulacionService.getByOfertaId(this.ofertaId).pipe(
      switchMap((postulaciones: Postulacion[]) => {
        if (!postulaciones.length) return of([]);
        return forkJoin(postulaciones.map(p => this.mapearPostulacionConEstudiante(p)));
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.onPostulacionesCargadas(data);
        this.ultimaActualizacionPostulaciones.set(new Date());
      },
      error: () => this.cargandoPostulaciones.set(false)
    });
  }

  private mapearPostulacionConEstudiante(p: Postulacion): Observable<PostulacionConEstudiante> {
    if (!p.idEstudiante) {
      return of({ ...p, ...this.estadoPostulacion(p) } as PostulacionConEstudiante);
    }
    
    return forkJoin({
      usuario: this.usuarioService.getUsuario(p.idEstudiante),
      actividades: this.actividadEstudianteService.getByIdEstudiante(p.idEstudiante)
    }).pipe(
      map(({ usuario, actividades }) => ({
        ...p,
        usuario,
        horasCompletadas: this.calcularHorasCompletadas(actividades),
        ...this.estadoPostulacion(p)
      } as PostulacionConEstudiante))
    );
  }

  private calcularHorasCompletadas(actividades: ActividadEstudiante[]): number {
    return actividades
      .filter(a => a.asistencia)
      .reduce((acc, a) => acc + (a.valorHoras ?? 0), 0);
  }

  private onPostulacionesCargadas(data: PostulacionConEstudiante[]): void {
    this.postulaciones.set(data);
    this.cargandoPostulaciones.set(false);
    this.verificarEvaluaciones(data);
  }

  private verificarEvaluaciones(data: PostulacionConEstudiante[]) {
    const evaluables = data.filter(p => this.esElegibleParaEvaluacion(p));
    evaluables.forEach(p => {
      this.evaluacionService.getEvaluaciones(p.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (resp) => {
          const evalEnt = resp.data.find(e => e.tipoEvaluador === 'ENTIDAD');
          if (evalEnt) {
            this.evaluacionesEnviadas.update(set => {
              set.add(p.id);
              return new Set(set);
            });
          }
        }
      });
    });
  }

  private esElegibleParaEvaluacion(p: PostulacionConEstudiante): boolean {
    const estadoInactivo = p.estado === false || String(p.estado) === 'false';
    const aceptadoConFecha = estadoInactivo && !p.rechazado && !!p.fechaAceptado;
    const horasCompletadas = (p.horasCompletadas ?? 0) >= HORAS_REQUERIDAS;
    return aceptadoConFecha || horasCompletadas;
  }

  onActividadChange(actividad: Actividad | null) {
    this.actividadSeleccionada.set(actividad);
    this.vistaActiva.set('asistencia');
    if (!actividad) { this.registros.set([]); return; }
    this.cargandoRegistros.set(true);
    this.actividadEstudianteService.getByIdActividad(actividad.id).pipe(
      switchMap((registros: ActividadEstudiante[]) => {
        if (!registros.length) return of([]);
        const requests = registros.map((r: ActividadEstudiante) =>
          this.usuarioService.getUsuario(r.idEstudiante).pipe(
            switchMap(u => of({ ...r, usuario: u } as RegistroConEstudiante))
          )
        );
        return forkJoin(requests);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data: RegistroConEstudiante[]) => {
        this.registros.set(data);
        this.cargandoRegistros.set(false);
        this.ultimaActualizacionRegistros.set(new Date());
      },
      error: () => this.cargandoRegistros.set(false)
    });
  }

  recargarRegistros(): void {
    const act = this.actividadSeleccionada();
    if (act) {
      this.onActividadChange(act);
    }
  }

  onVistaChange(value: string | number | undefined) {
    if (value === 'asistencia' || value === 'calificaciones' || value === 'certificados') {
      this.vistaActiva.set(value);
    }
  }

  descargarCertificadoEstudiante(estudianteId?: string) {
    if (!estudianteId) return;
    this.certificadoService.descargarCertificadoEstudiante(estudianteId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => openBlob(blob),
        error: (err) => {
          console.error('Error al descargar certificado:', err);
          const detail = err?.error?.mensaje || 'No se pudo generar el certificado. El estudiante debe haber completado la totalidad de sus horas de servicio social.';
          this.messageService.add({
            severity: 'error',
            summary: 'Error al generar certificado',
            detail
          });
        }
      });
  }

  estaCalificado(registro: ActividadEstudiante | null | undefined): boolean {
    return Boolean(
      registro?.asistencia &&
      registro?.calificacion != null &&
      Number(registro.calificacion) !== 0
    );
  }

  abrirCalificacion(registro: RegistroConEstudiante) {
    this.abrirDialog(
      ModalCalificacionComponent,
      this.estaCalificado(registro) ? 'Editar Calificación' : 'Calificar Actividad',
      {
        registro,
        actividad: this.actividadSeleccionada(),
        usuario: registro.usuario
      },
      (refresh: boolean) => refresh && this.onActividadChange(this.actividadSeleccionada())
    );
  }

  confirmarAceptar(postulacion: PostulacionConEstudiante) {
    this.confirmationService.confirm({
      message: `¿Aceptar a <strong>${postulacion.usuario?.nombres} ${postulacion.usuario?.apellidos}</strong> en esta plaza?`,
      header: 'Confirmar Aceptación',
      icon: 'pi pi-check-circle',
      acceptLabel: 'Sí, aceptar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.postulacionService.aceptar(postulacion.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Aceptado', detail: 'Estudiante aceptado correctamente.' });
            this.cargarPostulaciones();
          },
          error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo aceptar la postulación.' })
        });
      }
    });
  }

  confirmarRechazar(postulacion: PostulacionConEstudiante) {
    this.confirmationService.confirm({
      message: `¿Rechazar la postulación de <strong>${postulacion.usuario?.nombres} ${postulacion.usuario?.apellidos}</strong>?`,
      header: 'Confirmar Rechazo',
      icon: 'pi pi-times-circle',
      acceptLabel: 'Sí, rechazar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.postulacionService.rechazar(postulacion.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: () => {
            this.messageService.add({ severity: 'info', summary: 'Rechazado', detail: 'Postulación rechazada.' });
            this.cargarPostulaciones();
          },
          error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo rechazar la postulación.' })
        });
      }
    });
  }

  abrirEvaluacionEstudiante(postulacion: PostulacionConEstudiante) {
    this.abrirDialog(
      ModalEvaluacionComponent,
      `Evaluar a ${postulacion.usuario?.nombres}`,
      {
        tipo: 'entidad',
        postulacionId: postulacion.id
      },
      (enviado: boolean) => {
        if (enviado) {
          this.evaluacionesEnviadas.update(set => {
            set.add(postulacion.id);
            return new Set(set);
          });
        }
      }
    );
  }

  private estadoPostulacion(p: Postulacion): { estadoLabel: string; estadoSeverity: 'success' | 'danger' | 'warn' | 'info' } {
    if (p.rechazado) return { estadoLabel: 'Rechazado', estadoSeverity: 'danger' };
    if (p.estado) return { estadoLabel: 'En curso', estadoSeverity: 'info' };
    if (p.fechaAceptado) return { estadoLabel: 'Finalizado', estadoSeverity: 'success' };
    return { estadoLabel: 'Pendiente', estadoSeverity: 'warn' };
  }

  abrirEvidencia(fileName: string): void {
    if (!fileName) return;
    this.actividadEstudianteService.getArchivo(fileName).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => openBlob(blob),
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

  abrirCrearActividad() {
    this.abrirDialog(
      ModalActividadComponent,
      'Nueva Actividad',
      { ofertaId: this.ofertaId },
      (result: Actividad | false) => result && this.cargarActividades(result.id)
    );
  }

  abrirEditarActividad(actividad: Actividad) {
    this.abrirDialog(
      ModalActividadComponent,
      'Editar Actividad',
      { ofertaId: this.ofertaId, actividad },
      (result: Actividad | false) => result && this.cargarActividades(actividad.id)
    );
  }

  private abrirDialog<T>(
    component: any,
    header: string,
    data: any,
    onCloseCallback?: (result: any) => void
  ): void {
    const ref = this.dialogService.open(component, {
      header,
      width: component === ModalCalificacionComponent ? '560px' : '620px',
      contentStyle: { overflow: 'auto', padding: '1.5rem' },
      baseZIndex: 10000,
      data
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(result => {
      if (onCloseCallback) onCloseCallback(result);
    });
  }

  confirmarEliminarActividad(actividad: Actividad): void {
    this.confirmationService.confirm({
      message: `¿Estás seguro de que deseas eliminar la actividad <strong>${actividad.titulo}</strong>? Esta acción no se puede deshacer.`,
      header: 'Eliminar Actividad',
      icon: 'pi pi-trash',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.ejecutarEliminacion(actividad)
    });
  }

  private ejecutarEliminacion(actividad: Actividad): void {
    this.actividadService.delete(actividad.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onEliminarExitoso(actividad),
        error: (err) => this.onEliminarError(err)
      });
  }

  private onEliminarExitoso(actividad: Actividad): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Eliminada',
      detail: 'Actividad eliminada correctamente.'
    });
    if (this.actividadSeleccionada()?.id === actividad.id) {
      this.actividadSeleccionada.set(null);
      this.registros.set([]);
    }
    this.cargarActividades();
  }

  private onEliminarError(err: any): void {
    console.error('Error al eliminar actividad:', err);
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: 'No se pudo eliminar la actividad.'
    });
  }

  volver() {
    this.router.navigate(['/entidad/plazas']);
  }
}

