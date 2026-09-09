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
import { forkJoin, map, of, switchMap } from 'rxjs';

import { AsistenciaDiariaComponent } from '../../components/asistencia-diaria/asistencia-diaria.component';

import { ActividadService } from '@services/actividades/actividad.service';
import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';

import { UsuarioService } from '@services/usuarios/usuario.service';
import { OfertaEntidadService } from '@services/ofertas/oferta-entidad.service';
import { EvaluacionService } from '@services/evaluaciones/evaluacion.service';
import { ModalEvaluacionComponent } from '@shared/components/modal-evaluacion/modal-evaluacion.component';
import { openBlob } from '@shared/utils';

import { HORAS_REQUERIDAS } from '../../utils/progreso.utils';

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
  private readonly destroyRef = inject(DestroyRef);

  ofertaId = '';

  readonly horasRequeridas = HORAS_REQUERIDAS;

  readonly oferta = signal<OfertaEntidad | null>(null);
  readonly actividades = signal<Actividad[]>([]);
  readonly actividadSeleccionada = signal<Actividad | null>(null);
  vistaActivaValue: 'asistencia' | 'calificaciones' = 'asistencia';

  readonly registros = signal<RegistroConEstudiante[]>([]);
  readonly postulaciones = signal<PostulacionConEstudiante[]>([]);
  readonly evaluacionesEnviadas = signal<Set<string>>(new Set());

  readonly cargandoOferta = signal(true);
  readonly cargandoActividades = signal(true);
  readonly cargandoRegistros = signal(false);
  readonly cargandoPostulaciones = signal(true);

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

  cargarPostulaciones() {
    this.cargandoPostulaciones.set(true);
    this.postulacionService.getByOfertaId(this.ofertaId).pipe(
      switchMap((postulaciones: Postulacion[]) => {
        if (!postulaciones.length) return of([]);
        const requests = postulaciones.map(p =>
          p.idEstudiante
            ? forkJoin({
                usuario: this.usuarioService.getUsuario(p.idEstudiante),
                actividades: this.actividadEstudianteService.getByIdEstudiante(p.idEstudiante)
              }).pipe(
                map(({ usuario, actividades }) => {
                  const horas = actividades
                    .filter(a => a.asistencia)
                    .reduce((acc, a) => acc + (a.valorHoras ?? 0), 0);
                  const estado = this.estadoPostulacion(p);
                  return { ...p, usuario, horasCompletadas: horas, ...estado } as PostulacionConEstudiante;
                })
              )
            : of({ ...p, ...this.estadoPostulacion(p) } as PostulacionConEstudiante)
        );
        return forkJoin(requests);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data: PostulacionConEstudiante[]) => { 
        this.postulaciones.set(data); 
        this.cargandoPostulaciones.set(false);
        this.verificarEvaluaciones(data);
      },
      error: () => this.cargandoPostulaciones.set(false)
    });
  }

  private verificarEvaluaciones(data: PostulacionConEstudiante[]) {
    const evaluables = data.filter(p => ((p.estado === false || String(p.estado) === 'false') && !p.rechazado && p.fechaAceptado) || (p.horasCompletadas ?? 0) >= HORAS_REQUERIDAS);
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

  onActividadChange(actividad: Actividad | null) {
    this.actividadSeleccionada.set(actividad);
    this.vistaActivaValue = 'asistencia';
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
      next: (data: RegistroConEstudiante[]) => { this.registros.set(data); this.cargandoRegistros.set(false); },
      error: () => this.cargandoRegistros.set(false)
    });
  }

  abrirCalificacion(registro: RegistroConEstudiante) {
    const ref = this.dialogService.open(ModalCalificacionComponent, {
      header: registro.asistencia ? 'Editar Calificación' : 'Calificar Actividad',
      width: '560px',
      contentStyle: { overflow: 'auto', padding: '1.5rem' },
      baseZIndex: 10000,
      data: {
        registro,
        actividad: this.actividadSeleccionada(),
        usuario: registro.usuario
      }
    });
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((refresh: boolean) => {
      if (refresh) this.onActividadChange(this.actividadSeleccionada());
    });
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
    const ref = this.dialogService.open(ModalEvaluacionComponent, {
      header: `Evaluar a ${postulacion.usuario?.nombres}`,
      width: '500px',
      data: {
        tipo: 'entidad',
        postulacionId: postulacion.id
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((enviado: boolean) => {
      if (enviado) {
        this.evaluacionesEnviadas.update(set => {
          set.add(postulacion.id);
          return new Set(set);
        });
      }
    });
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
    const ref = this.dialogService.open(ModalActividadComponent, {
      header: 'Nueva Actividad',
      width: '620px',
      contentStyle: { overflow: 'auto', padding: '1.5rem' },
      baseZIndex: 10000,
      data: {
        ofertaId: this.ofertaId
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result: Actividad | false) => {
      if (result) {
        this.cargarActividades(result.id);
      }
    });
  }

  abrirEditarActividad(actividad: Actividad) {
    const ref = this.dialogService.open(ModalActividadComponent, {
      header: 'Editar Actividad',
      width: '620px',
      contentStyle: { overflow: 'auto', padding: '1.5rem' },
      baseZIndex: 10000,
      data: {
        ofertaId: this.ofertaId,
        actividad
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result: Actividad | false) => {
      if (result) {
        this.cargarActividades(actividad.id);
      }
    });
  }

  confirmarEliminarActividad(actividad: Actividad) {
    this.confirmationService.confirm({
      message: `¿Estás seguro de que deseas eliminar la actividad <strong>${actividad.titulo}</strong>? Esta acción no se puede deshacer.`,
      header: 'Eliminar Actividad',
      icon: 'pi pi-trash',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.actividadService.delete(actividad.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: () => {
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
          },
          error: (err) => {
            console.error('Error al eliminar actividad:', err);
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'No se pudo eliminar la actividad.'
            });
          }
        });
      }
    });
  }

  volver() {
    this.router.navigate(['/entidad/plazas']);
  }
}

