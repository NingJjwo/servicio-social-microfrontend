import { Component, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { MessageService } from 'primeng/api';
import { Observable } from 'rxjs';

/** Vista mínima de la oferta que el modal necesita renderizar. */
export interface InscripcionOferta {
  id: string;
  nombre: string;
  descripcion: string;
  requisitos: string;
  cupos: number;
  horario: string;
  fechaInicio: string;
  fechaFin: string;
  municipio: string;
  departamento: string;
  nombreEntidad: string;
  imageUrl: string;
}

/** Vista mínima de la postulación existente que el modal necesita evaluar. */
export interface InscripcionPostulacion {
  estado?: boolean;
  rechazado?: boolean;
  fechaAceptado?: string;
}

/** Datos de entrada: el llamador (landing) aporta identidad y submit. */
export interface InscripcionData {
  offer: InscripcionOferta;
  userPostulacion: InscripcionPostulacion | null;
  isUserAcceptedInAny: boolean;
  dominantColor?: string;
  brandColor?: string;
  /** ss-id resuelto por el llamador; null = sin sesión. */
  estudianteId: string | null;
  /** Postulación delegada al llamador (dueño del dominio). */
  submit: (ofertaId: string, estudianteId: string) => Observable<unknown>;
}

@Component({
  selector: 'app-modal-inscripcion',
  standalone: true,
  imports: [CommonModule, ButtonModule, TagModule, DividerModule],
  templateUrl: './modal-inscripcion.component.html',
})
export class ModalInscripcionComponent {
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly data = this.config.data as InscripcionData;
  readonly offer = signal<InscripcionOferta>(this.data.offer);
  readonly userPostulacion = signal<InscripcionPostulacion | null>(this.data.userPostulacion);
  readonly isUserAcceptedInAny = signal<boolean>(this.data.isUserAcceptedInAny);
  readonly dominantColor = signal<string | undefined>(this.data.dominantColor);
  readonly brandColor = signal<string | undefined>(this.data.brandColor);
  readonly isSubmitting = signal(false);

  inscribirse() {
    const estudianteId = this.data.estudianteId;

    if (!estudianteId) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error de sesión',
        detail: 'No se pudo identificar al estudiante. Por favor, inicia sesión de nuevo.'
      });
      return;
    }

    this.isSubmitting.set(true);

    this.data.submit(this.offer().id, estudianteId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Inscripción Exitosa',
          detail: 'Tu postulación ha sido enviada correctamente.'
        });
        this.isSubmitting.set(false);
        this.ref.close(true);
      },
      error: (err) => {
        console.error('Error postulating:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Hubo un problema al procesar tu inscripción. Inténtalo más tarde.'
        });
        this.isSubmitting.set(false);
      }
    });
  }

  close() {
    this.ref.close();
  }
}
