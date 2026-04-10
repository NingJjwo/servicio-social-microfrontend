import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { MessageService } from 'primeng/api';
import { PostulacionService } from '@services/postulacion.service';
import { AuthService } from 'feature-auth';
import { OfertaEntidad } from '@models/oferta-entidad.model';
import { Postulacion, PostulacionRequest } from '@models/postulacion.model';

@Component({
  selector: 'app-modal-inscripcion',
  standalone: true,
  imports: [CommonModule, ButtonModule, TagModule, DividerModule],
  templateUrl: './modal-inscripcion.component.html',
})
export class ModalInscripcionComponent {
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly postulacionService = inject(PostulacionService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  readonly offer = signal<OfertaEntidad>(this.config.data.offer);
  readonly userPostulacion = signal<Postulacion | null>(this.config.data.userPostulacion);
  readonly isUserAcceptedInAny = signal<boolean>(this.config.data.isUserAcceptedInAny);
  readonly dominantColor = signal<string>(this.config.data.dominantColor);
  readonly brandColor = signal<string>(this.config.data.brandColor);
  readonly isSubmitting = signal(false);

  inscribirse() {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];

    if (!ssId) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error de sesión',
        detail: 'No se pudo identificar al estudiante. Por favor, inicia sesión de nuevo.'
      });
      return;
    }

    const request: PostulacionRequest = {
      idEstudiante: ssId,
      idOfertaEntSs: this.offer().id
    };

    this.isSubmitting.set(true);

    this.postulacionService.postular(request).subscribe({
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
