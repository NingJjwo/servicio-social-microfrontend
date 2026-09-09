import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { MessageService } from 'primeng/api';
import { ActividadService } from '@services/actividades/actividad.service';
import { Actividad, ActividadRequest } from '@models/actividades/actividad.model';

@Component({
  selector: 'app-modal-actividad',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    DatePickerModule,
    SelectModule
  ],
  templateUrl: './modal-actividad.component.html'
})
export class ModalActividadComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ref = inject(DynamicDialogRef);
  private readonly config = inject(DynamicDialogConfig);
  private readonly actividadService = inject(ActividadService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  form!: FormGroup;
  isEdit = false;
  ofertaId!: string;
  actividadId?: string;
  loading = false;
  submitAttempted = false;

  readonly tiposActividad = [
    { label: 'Presencial', value: 'Presencial' },
    { label: 'Virtual', value: 'Virtual' },
    { label: 'Híbrido', value: 'Híbrido' },
    { label: 'Taller', value: 'Taller' },
    { label: 'Capacitación', value: 'Capacitación' },
    { label: 'Proyecto', value: 'Proyecto' },
    { label: 'Jornada', value: 'Jornada' }
  ];

  ngOnInit(): void {
    this.ofertaId = this.config.data?.ofertaId;
    const actividad: Actividad | undefined = this.config.data?.actividad;
    this.isEdit = !!actividad;

    this.form = this.fb.group({
      titulo: ['', [Validators.required, Validators.maxLength(150)]],
      descripcion: ['', [Validators.required]],
      tipo: ['Presencial', [Validators.required]],
      valorHoras: [1, [Validators.required, Validators.min(1), Validators.max(200)]],
      horaInicio: [null, [Validators.required]],
      horaFin: [null, [Validators.required]]
    });

    if (this.isEdit && actividad) {
      this.actividadId = actividad.id;
      this.form.patchValue({
        titulo: actividad.titulo,
        descripcion: actividad.descripcion,
        tipo: actividad.tipo || 'Presencial',
        valorHoras: actividad.valorHoras,
        horaInicio: actividad.horaInicio ? new Date(actividad.horaInicio) : null,
        horaFin: actividad.horaFin ? new Date(actividad.horaFin) : null
      });
    }
  }

  isFieldInvalid(field: string): boolean {
    const control = this.form.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched || this.submitAttempted));
  }

  guardar(): void {
    this.submitAttempted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.value;
    const inicio = val.horaInicio instanceof Date ? val.horaInicio : new Date(val.horaInicio);
    const fin = val.horaFin instanceof Date ? val.horaFin : new Date(val.horaFin);

    if (fin < inicio) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Fechas Inválidas',
        detail: 'La fecha/hora de fin no puede ser anterior a la de inicio.'
      });
      return;
    }

    this.loading = true;

    const payload: ActividadRequest = {
      titulo: val.titulo.trim(),
      descripcion: val.descripcion.trim(),
      tipo: val.tipo,
      valorHoras: Number(val.valorHoras),
      horaInicio: inicio.toISOString(),
      horaFin: fin.toISOString(),
      ofertaEntidad: this.ofertaId
    };


    if (this.isEdit && this.actividadId) {
      this.actividadService.update(this.actividadId, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (actividadActualizada) => {
          this.messageService.add({
            severity: 'success',
            summary: 'Éxito',
            detail: 'Actividad actualizada exitosamente.'
          });
          this.loading = false;
          this.ref.close(actividadActualizada || true);
        },
        error: (err) => {
          console.error('Error al actualizar actividad:', err);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo actualizar la actividad.'
          });
          this.loading = false;
        }
      });
    } else {
      this.actividadService.create(payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (actividadCreada) => {
          this.messageService.add({
            severity: 'success',
            summary: 'Éxito',
            detail: 'Actividad creada exitosamente.'
          });
          this.loading = false;
          this.ref.close(actividadCreada || true);
        },
        error: (err) => {
          console.error('Error al crear actividad:', err);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo crear la actividad.'
          });
          this.loading = false;
        }
      });
    }
  }

  cancelar(): void {
    this.ref.close(false);
  }
}
