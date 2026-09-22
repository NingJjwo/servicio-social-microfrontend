import { Component, inject, signal, OnInit, DestroyRef, Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { AutoCompleteModule, AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { TextareaModule } from 'primeng/textarea';
import { FileUploadModule } from 'primeng/fileupload';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { FloatLabelModule } from 'primeng/floatlabel';
import { MessageService } from 'primeng/api';

import { ActividadService } from '@services/actividades/actividad.service';
import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';
import { AuthService } from 'shared-auth';
import { Actividad } from '@models/actividades/actividad.model';
import { Postulacion } from '@models/postulaciones/postulacion.model';
import { ActividadEstudiante } from '@models/actividades/actividad-estudiante.model';

@Component({
  selector: 'app-modal-registro-actividad',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AutoCompleteModule,
    TextareaModule,
    FileUploadModule,
    ButtonModule,
    TagModule,
    DividerModule,
    FloatLabelModule
  ],
  templateUrl: './modal-registro-actividad.component.html',
})
export class ModalRegistroActividadComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly actividadService = inject(ActividadService);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly postulacion = signal<Postulacion>(this.config.data.postulacion);
  readonly misActividades = this.config.data.misActividades as Signal<ActividadEstudiante[]>;

  readonly allActividades = signal<Actividad[]>([]);
  readonly filteredActividades = signal<Actividad[]>([]);
  readonly isSubmitting = signal(false);

  readonly registerForm: FormGroup = this.fb.group({
    actividad: [null, Validators.required],
    retroalimentacion: ['', [Validators.required, Validators.minLength(10)]]
  });

  selectedFile: File | null = null;

  ngOnInit(): void {
    this.cargarActividades();
  }

  private cargarActividades(): void {
    const idOferta = this.postulacion().idOfertaEntSs;
    if (!idOferta) return;

    this.actividadService.getByIdOferta(idOferta).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actividades) => {
        const hoy = new Date();
        const misActividadesRegistradas = this.misActividades();
        this.allActividades.set(actividades.filter(a => this.estaVigente(a, hoy) && !this.yaRegistrada(a, misActividadesRegistradas)));
      },
      error: (err) => console.error('Error fetching activities:', err)
    });
  }

  private estaVigente(a: Actividad, hoy: Date): boolean {
    const inicio = new Date(a.horaInicio);
    const fin = new Date(a.horaFin);
    return hoy >= inicio && hoy <= fin;
  }

  private yaRegistrada(a: Actividad, registradas: ActividadEstudiante[]): boolean {
    return registradas.some((ma) => ma.idActividad === a.id);
  }

  filterActividades(event: AutoCompleteCompleteEvent): void {
    const query = event.query.toLowerCase();
    this.filteredActividades.set(
      this.allActividades().filter(a => a.titulo.toLowerCase().includes(query))
    );
  }

  onFileSelect(event: { files: File[] }): void {
    if (event.files && event.files.length > 0) {
      this.selectedFile = event.files[0];
    }
  }

  onFileRemove(): void {
    this.selectedFile = null;
  }

  onSubmit(): void {
    if (this.registerForm.invalid || !this.selectedFile) {
      if (!this.selectedFile) {
        this.messageService.add({ severity: 'warn', summary: 'Archivo requerido', detail: 'Debes subir una evidencia para registrar las horas.' });
      }
      this.registerForm.markAllAsTouched();
      return;
    }

    const ssId = this.getSsId();
    if (!ssId) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo identificar al estudiante.' });
      return;
    }

    this.isSubmitting.set(true);
    this.actividadEstudianteService.create(this.buildFormData(ssId)).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSubmitSuccess(),
      error: (err) => this.onSubmitError(err)
    });
  }

  private getSsId(): string | undefined {
    const tokenPayload = this.authService.currentUser();
    return (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | undefined;
  }

  private buildFormData(ssId: string): FormData {
    const formData = new FormData();
    formData.append('idActividad', this.registerForm.get('actividad')?.value.id);
    formData.append('idEstudiante', ssId);
    formData.append('retroalimentacionEst', this.registerForm.get('retroalimentacion')?.value);
    formData.append('archivoEvidencia', this.selectedFile as File);
    return formData;
  }

  private onSubmitSuccess(): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Reporte Enviado',
      detail: 'Tu reporte de horas ha sido enviado correctamente.'
    });
    this.isSubmitting.set(false);
    this.ref.close(true);
  }

  private onSubmitError(err: unknown): void {
    console.error('Error creating activity record:', err);
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Hubo un problema al enviar el reporte. Inténtalo de nuevo.'
    });
    this.isSubmitting.set(false);
  }

  close(): void {
    this.ref.close();
  }
}
