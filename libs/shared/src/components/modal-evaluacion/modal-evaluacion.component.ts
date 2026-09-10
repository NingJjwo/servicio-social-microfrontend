import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { MessageService } from 'primeng/api';
import { EvaluacionService } from '../../services/evaluaciones/evaluacion.service';
import { TipoEvaluador } from '../../models/evaluaciones/evaluacion.model';

@Component({
  selector: 'app-modal-evaluacion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    TextareaModule
  ],
  templateUrl: './modal-evaluacion.component.html',
  styleUrl: './modal-evaluacion.component.scss'
})
export class ModalEvaluacionComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ref = inject(DynamicDialogRef);
  private readonly config = inject(DynamicDialogConfig);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  tipo = signal<'estudiante' | 'entidad'>('estudiante');
  postulacionId = '';
  evaluacionForm!: FormGroup;
  enviando = signal(false);

  readonly colorClass = computed(() => this.tipo() === 'estudiante' ? 'actor-estudiante' : 'actor-entidad');

  // Criterios dinámicos según el tipo
  criterios = [
    { label: '', field: 'criterio1', value: 0 },
    { label: '', field: 'criterio2', value: 0 },
    { label: '', field: 'criterio3', value: 0 }
  ];

  ngOnInit(): void {
    this.tipo.set(this.config.data.tipo);
    this.postulacionId = this.config.data.postulacionId;

    this.configurarCriterios();
    this.initForm();
  }

  private configurarCriterios(): void {
    if (this.tipo() === 'estudiante') {
      this.criterios[0].label = 'Acompañamiento de la entidad';
      this.criterios[1].label = 'Aprendizaje obtenido';
      this.criterios[2].label = 'Logística y recursos';
    } else {
      this.criterios[0].label = 'Compromiso del estudiante';
      this.criterios[1].label = 'Puntualidad';
      this.criterios[2].label = 'Desempeño en actividades';
    }
  }

  private initForm(): void {
    this.evaluacionForm = this.fb.group({
      criterio1: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
      criterio2: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
      criterio3: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
      comentario: ['', [Validators.maxLength(1000)]]
    });
  }

  setRating(field: string, value: number): void {
    this.evaluacionForm.get(field)?.setValue(value);
    const criterio = this.criterios.find(c => c.field === field);
    if (criterio) criterio.value = value;
  }

  enviar(): void {
    if (this.evaluacionForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Atención',
        detail: 'Por favor califique todos los aspectos antes de enviar.'
      });
      return;
    }

    this.enviando.set(true);
    const formValue = this.evaluacionForm.value;

    if (this.tipo() === 'estudiante') {
      this.evaluacionService.evaluarComoEstudiante(this.postulacionId, {
        acompaniamiento: formValue.criterio1,
        aprendizaje: formValue.criterio2,
        logistica: formValue.criterio3,
        comentario: formValue.comentario
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.finalizarExito(),
        error: (err) => this.manejarError(err)
      });
    } else {
      this.evaluacionService.evaluarComoEntidad(this.postulacionId, {
        compromiso: formValue.criterio1,
        puntualidad: formValue.criterio2,
        desempenio: formValue.criterio3,
        comentario: formValue.comentario
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => this.finalizarExito(),
        error: (err) => this.manejarError(err)
      });
    }
  }

  private finalizarExito(): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Éxito',
      detail: 'Evaluación enviada correctamente. ¡Gracias por tu retroalimentación!'
    });
    this.ref.close(true);
  }

  private manejarError(err: unknown): void {
    this.enviando.set(false);
    const msg = (err as { error?: { mensaje?: string } })?.error?.mensaje || 'No se pudo enviar la evaluación.';
    this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
  }

  cancelar(): void {
    this.ref.close();
  }
}
