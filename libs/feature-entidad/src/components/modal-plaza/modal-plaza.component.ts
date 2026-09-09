import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { OfertaEntidadService } from '@services/ofertas/oferta-entidad.service';
import { MessageModule } from 'primeng/message';

@Component({
  selector: 'app-modal-plaza',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    DatePickerModule,
    MessageModule
  ],
  templateUrl: './modal-plaza.component.html'
})
export class ModalPlazaComponent implements OnInit {
  private fb = inject(FormBuilder);
  private ref = inject(DynamicDialogRef);
  private config = inject(DynamicDialogConfig);
  private ofertaService = inject(OfertaEntidadService);
  private readonly destroyRef = inject(DestroyRef);

  form!: FormGroup;
  isEdit = false;
  entidadId!: string;
  ofertaId?: string;
  loading = false;
  submitAttempted = false;

  ngOnInit() {
    this.entidadId = this.config.data?.entidadId;
    const oferta = this.config.data?.oferta;
    this.isEdit = !!oferta;

    this.form = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: ['', Validators.required],
      cupos: [0, [Validators.required, Validators.min(1)]],
      horario: ['', Validators.required],
      requisitos: ['', Validators.required],
      fechaInicio: [null, Validators.required],
      fechaFin: [null, Validators.required]
    });

    if (this.isEdit) {
      this.ofertaId = oferta.id;
      this.form.patchValue({
        nombre: oferta.nombre,
        descripcion: oferta.descripcion,
        cupos: oferta.cupos,
        horario: oferta.horario,
        requisitos: oferta.requisitos,
        fechaInicio: oferta.fechaInicio ? new Date(oferta.fechaInicio) : null,
        fechaFin: oferta.fechaFin ? new Date(oferta.fechaFin) : null
      });
    }
  }

  isFieldInvalid(field: string): boolean {
    const control = this.form.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched || this.submitAttempted));
  }

  guardar() {
    this.submitAttempted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    const payload = {
      ...this.form.value,
      idEntidadSs: this.entidadId,
      estado: 'ACTIVO'
    };

    if (this.isEdit) {
      this.ofertaService.update(this.ofertaId!, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.ref.close(true),
        error: () => { this.loading = false; }
      });
    } else {
      this.ofertaService.create(payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.ref.close(true),
        error: () => { this.loading = false; }
      });
    }
  }

  cancelar() {
    this.ref.close(false);
  }
}
