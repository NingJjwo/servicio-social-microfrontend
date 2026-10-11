import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { DividerModule } from 'primeng/divider';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';

import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';
import { openBlob } from '@shared/utils';
import { FieldInvalidPipe } from '@shared/pipes/field-invalid.pipe';
import { ActividadEstudiante, CalificacionActividadEstudiante } from '@models/actividades/actividad-estudiante.model';
import { Actividad } from '@models/actividades/actividad.model';
import { Usuario } from '@models/usuarios/usuario.model';

@Component({
  selector: 'app-modal-calificacion',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    TextareaModule,
    InputNumberModule,
    DividerModule,
    TagModule,
    FieldInvalidPipe
  ],
  templateUrl: './modal-calificacion.component.html'
})
export class ModalCalificacionComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly registro = signal<ActividadEstudiante>(this.config.data.registro);
  readonly actividad = signal<Actividad>(this.config.data.actividad);
  readonly usuario = signal<Usuario>(this.config.data.usuario);
  readonly isSubmitting = signal(false);

  get esNuevaCalificacion(): boolean {
    return !this.estaCalificado(this.registro());
  }

  estaCalificado(registro: ActividadEstudiante | null | undefined): boolean {
    return Boolean(
      registro?.asistencia &&
      registro?.calificacion != null &&
      Number(registro.calificacion) !== 0
    );
  }

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.buildForm();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.isSubmitting.set(true);
    this.saveCalificacion(this.buildPayload());
  }

  private buildForm(): FormGroup {
    const calificacionInicial = this.estaCalificado(this.registro()) ? this.registro().calificacion : null;
    return this.fb.group({
      calificacion: [calificacionInicial, [Validators.required, Validators.min(0), Validators.max(5)]],
      observacion: [this.registro().observacion ?? '', Validators.required],
      retroalimentacionEnt: [this.registro().retroalimentacionEnt ?? '', Validators.required]
    });
  }

  private buildPayload(): CalificacionActividadEstudiante {
    return this.form.value;
  }

  private saveCalificacion(payload: CalificacionActividadEstudiante): void {
    this.actividadEstudianteService.calificar(this.registro().id, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError()
    });
  }

  private onSaveSuccess(): void {
    this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Calificación guardada correctamente.' });
    this.isSubmitting.set(false);
    this.ref.close(true);
  }

  private onSaveError(): void {
    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar la calificación.' });
    this.isSubmitting.set(false);
  }

  cancelar() {
    this.ref.close(false);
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
}
