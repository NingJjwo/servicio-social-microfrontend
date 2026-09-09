import { Component, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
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
  readonly misActividadesSignal = signal<any>(this.config.data.misActividades); 

  readonly allActividades = signal<Actividad[]>([]);
  readonly filteredActividades = signal<Actividad[]>([]);
  readonly isSubmitting = signal(false);

  registerForm: FormGroup;
  selectedFile: File | null = null;

  constructor() {
    this.registerForm = this.fb.group({
      actividad: [null, Validators.required],
      retroalimentacion: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit(): void {
    this.cargarActividades();
  }

  private cargarActividades(): void {
    const idOferta = this.postulacion().idOfertaEntSs;
    if (!idOferta) return;

    this.actividadService.getByIdOferta(idOferta).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actividades) => {
        const hoy = new Date();
        const misActividadesRegistradas = this.misActividadesSignal()(); 

        const disponibles = actividades.filter(a => {
          
          const inicio = new Date(a.horaInicio);
          const fin = new Date(a.horaFin);
          const estaVigente = hoy >= inicio && hoy <= fin;

          
          const yaRegistrada = misActividadesRegistradas.some((ma: ActividadEstudiante) => ma.idActividad === a.id);

          return estaVigente && !yaRegistrada;
        });

        this.allActividades.set(disponibles);
      },
      error: (err) => console.error('Error fetching activities:', err)
    });
  }

  filterActividades(event: AutoCompleteCompleteEvent): void {
    const query = event.query.toLowerCase();
    this.filteredActividades.set(
      this.allActividades().filter(a => a.titulo.toLowerCase().includes(query))
    );
  }

  onFileSelect(event: any): void {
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

    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];

    if (!ssId) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo identificar al estudiante.' });
      return;
    }

    const formData = new FormData();
    formData.append('idActividad', this.registerForm.get('actividad')?.value.id);
    formData.append('idEstudiante', ssId);
    formData.append('retroalimentacionEst', this.registerForm.get('retroalimentacion')?.value);
    formData.append('archivoEvidencia', this.selectedFile);

    this.isSubmitting.set(true);
    this.actividadEstudianteService.create(formData).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Reporte Enviado',
          detail: 'Tu reporte de horas ha sido enviado correctamente.'
        });
        this.isSubmitting.set(false);
        this.ref.close(true);
      },
      error: (err) => {
        console.error('Error creating activity record:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Hubo un problema al enviar el reporte. Inténtalo de nuevo.'
        });
        this.isSubmitting.set(false);
      }
    });
  }

  close(): void {
    this.ref.close();
  }
}
