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
import { FieldInvalidPipe } from '@shared/pipes/field-invalid.pipe';
import { TIPOS_ACTIVIDAD } from '../../utils/actividad.utils';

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
    SelectModule,
    FieldInvalidPipe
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

  readonly tiposActividad = TIPOS_ACTIVIDAD;

  ngOnInit(): void {
    this.ofertaId = this.config.data?.ofertaId;
    const actividad: Actividad | undefined = this.config.data?.actividad;
    this.isEdit = !!actividad;
    this.actividadId = actividad?.id;
    this.form = this.buildForm(actividad);
  }

  guardar(): void {
    this.submitAttempted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const inicio = this.parseDate(this.form.value.horaInicio);
    const fin = this.parseDate(this.form.value.horaFin);
    if (!this.areDatesValid(inicio, fin)) return;

    this.loading = true;
    this.saveActivity(this.buildPayload(inicio, fin));
  }

  cancelar(): void {
    this.ref.close(false);
  }

  private buildForm(actividad?: Actividad): FormGroup {
    const form = this.fb.group({
      titulo: ['', [Validators.required, Validators.maxLength(150)]],
      descripcion: ['', [Validators.required]],
      tipo: ['Presencial', [Validators.required]],
      valorHoras: [1, [Validators.required, Validators.min(1), Validators.max(200)]],
      horaInicio: [null as Date | null, [Validators.required]],
      horaFin: [null as Date | null, [Validators.required]]
    });
    
    if (actividad) {
      this.parchearFormulario(form, actividad);
    }
    
    return form;
  }

  private parchearFormulario(form: FormGroup, actividad: Actividad): void {
    form.patchValue({
      titulo: actividad.titulo,
      descripcion: actividad.descripcion,
      tipo: actividad.tipo || 'Presencial',
      valorHoras: actividad.valorHoras,
      horaInicio: actividad.horaInicio ? new Date(actividad.horaInicio) : null,
      horaFin: actividad.horaFin ? new Date(actividad.horaFin) : null
    });
  }

  private parseDate(value: Date | string): Date {
    return value instanceof Date ? value : new Date(value);
  }

  private areDatesValid(inicio: Date, fin: Date): boolean {
    if (fin >= inicio) return true;
    this.messageService.add({
      severity: 'warn',
      summary: 'Fechas Inválidas',
      detail: 'La fecha/hora de fin no puede ser anterior a la de inicio.'
    });
    return false;
  }

  private buildPayload(inicio: Date, fin: Date): ActividadRequest {
    const val = this.form.value;
    return {
      titulo: val.titulo.trim(),
      descripcion: val.descripcion.trim(),
      tipo: val.tipo,
      valorHoras: Number(val.valorHoras),
      horaInicio: inicio.toISOString(),
      horaFin: fin.toISOString(),
      ofertaEntidad: this.ofertaId
    };
  }

  private saveActivity(payload: ActividadRequest): void {
    const request$ = this.isEdit && this.actividadId
      ? this.actividadService.update(this.actividadId, payload)
      : this.actividadService.create(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actividad) => this.onSaveSuccess(actividad),
      error: (err) => this.onSaveError(err)
    });
  }

  private onSaveSuccess(actividad: Actividad): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Éxito',
      detail: this.isEdit ? 'Actividad actualizada exitosamente.' : 'Actividad creada exitosamente.'
    });
    this.loading = false;
    this.ref.close(actividad);
  }

  private onSaveError(err: unknown): void {
    const action = this.isEdit ? 'actualizar' : 'crear';
    console.error(`Error al ${action} actividad:`, err);
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: `No se pudo ${action} la actividad.`
    });
    this.loading = false;
  }
}
