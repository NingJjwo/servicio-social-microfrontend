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
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';

import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';
import { openBlob } from '@shared/utils';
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
    TooltipModule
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
    return !this.registro().asistencia;
  }

  form!: FormGroup;

  ngOnInit() {
    this.form = this.fb.group({
      calificacion: [this.registro().calificacion ?? null, [Validators.required, Validators.min(0), Validators.max(5)]],
      observacion: [this.registro().observacion ?? '', Validators.required],
      retroalimentacionEnt: [this.registro().retroalimentacionEnt ?? '', Validators.required]
    });
  }

  isFieldInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.isSubmitting.set(true);
    const payload: CalificacionActividadEstudiante = this.form.value;
    this.actividadEstudianteService.calificar(this.registro().id, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Calificación guardada correctamente.' });
        this.isSubmitting.set(false);
        this.ref.close(true);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar la calificación.' });
        this.isSubmitting.set(false);
      }
    });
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
