import { Component, OnInit, OnDestroy, inject, signal, computed, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ToastModule } from 'primeng/toast';
import { CheckboxModule } from 'primeng/checkbox';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageService } from 'primeng/api';
import { Subject, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { AsistenciaService } from '../../services/asistencia.service';
import { AsistenciaEstudiante, EstadoValidacion } from '../../models/asistencia.model';
import { Actividad } from '@models/actividades/actividad.model';

@Component({
  selector: 'app-asistencia-diaria',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    TableModule,
    TagModule,
    TooltipModule,
    ToastModule,
    CheckboxModule,
    SkeletonModule
  ],
  providers: [MessageService],
  templateUrl: './asistencia-diaria.component.html'
})
export class AsistenciaDiariaComponent implements OnInit, OnDestroy {
  @Input({ required: true }) actividad!: Actividad;

  private readonly asistenciaService = inject(AsistenciaService);
  private readonly messageService = inject(MessageService);
  private readonly destroy$ = new Subject<void>();

  readonly estudiantes = signal<AsistenciaEstudiante[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly validando = signal<string | null>(null);

  readonly seleccionados = signal<Set<string>>(new Set());
  readonly modoAsistencia = signal<boolean>(true);

  readonly totalPresentes = computed(() =>
    this.estudiantes().filter(e => e.asistencia).length
  );

  readonly totalAusentes = computed(() =>
    this.estudiantes().filter(e => !e.asistencia).length
  );

  readonly todosSeleccionados = computed(() =>
    this.seleccionados().size === this.estudiantes().length && this.estudiantes().length > 0
  );

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  cargar(): void {
    this.cargando.set(true);
    this.seleccionados.set(new Set());
    this.asistenciaService.getEstudiantesByActividad(this.actividad.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.estudiantes.set(res);
          this.cargando.set(false);
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar la lista de estudiantes.' });
          this.cargando.set(false);
        }
      });
  }

  toggleSeleccion(idEstudiante: string): void {
    const current = new Set(this.seleccionados());
    if (current.has(idEstudiante)) {
      current.delete(idEstudiante);
    } else {
      current.add(idEstudiante);
    }
    this.seleccionados.set(current);
  }

  toggleTodos(): void {
    if (this.todosSeleccionados()) {
      this.seleccionados.set(new Set());
    } else {
      this.seleccionados.set(new Set(this.estudiantes().map(e => e.idEstudiante)));
    }
  }

  isSeleccionado(idEstudiante: string): boolean {
    return this.seleccionados().has(idEstudiante);
  }

  registrarMasivo(): void {
    const ids = Array.from(this.seleccionados());
    if (!ids.length) {
      this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Selecciona al menos un estudiante.' });
      return;
    }

    this.guardando.set(true);
    this.asistenciaService.registrarAsistencia({
      idActividad: this.actividad.id,
      idEstudiantes: ids,
      asistencia: this.modoAsistencia()
    }).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.messageService.add({ severity: 'success', summary: 'Registrado', detail: res.mensaje ?? 'Asistencia registrada correctamente.' });
          this.guardando.set(false);
          this.cargar();
        },
        error: (err: HttpErrorResponse) => {
          const detail = err.status === 400
            ? (err.error?.mensaje ?? 'No se puede registrar asistencia fuera del rango horario de la actividad.')
            : 'Error al registrar asistencia.';
          this.messageService.add({ severity: 'error', summary: 'Error', detail });
          this.guardando.set(false);
        }
      });
  }

  validar(idActividadEstudiante: string): void {
    this.validando.set(idActividadEstudiante);
    this.asistenciaService.validarActividad(idActividadEstudiante)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.messageService.add({ severity: 'success', summary: 'Validado', detail: res.mensaje ?? 'Actividad validada. Horas acumuladas.' });
          this.validando.set(null);
          this.cargar();
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo validar la actividad.' });
          this.validando.set(null);
        }
      });
  }

  getSeverityEstado(estado: EstadoValidacion): 'success' | 'warn' | 'danger' | 'secondary' {
    switch (estado) {
      case 'VALIDADO': return 'success';
      case 'PENDIENTE': return 'warn';
      case 'RECHAZADO': return 'danger';
      default: return 'secondary';
    }
  }

  getLabelAsistencia(asistencia: boolean): string {
    return asistencia ? 'Presente' : 'Ausente';
  }

  getSeverityAsistencia(asistencia: boolean): 'success' | 'danger' {
    return asistencia ? 'success' : 'danger';
  }
}
