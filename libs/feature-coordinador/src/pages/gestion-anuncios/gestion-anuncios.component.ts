import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { AnuncioService } from '@services/anuncios/anuncio.service';
import { AnuncioResponse, AnuncioRequest, Audiencia } from '@models/anuncios/anuncio.model';
import { MessageService, ConfirmationService } from 'primeng/api';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-gestion-anuncios',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    TableModule, ButtonModule, InputTextModule, TextareaModule,
    DatePickerModule, CheckboxModule, SelectModule, TagModule,
    DialogModule, ConfirmDialogModule, ToastModule, TooltipModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './gestion-anuncios.component.html',
  styleUrl: './gestion-anuncios.component.scss'
})
export class GestionAnunciosComponent implements OnInit {
  private readonly anuncioService = inject(AnuncioService);
  private readonly fb = inject(FormBuilder);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly anuncios = signal<AnuncioResponse[]>([]);
  readonly loading = signal(true);
  readonly guardando = signal(false);

  showModal = false;
  anuncioSeleccionado: AnuncioResponse | null = null;
  formAnuncio!: FormGroup;

  audiencias: { label: string, value: Audiencia }[] = [
    { label: 'Todos', value: 'TODOS' },
    { label: 'Estudiantes', value: 'ESTUDIANTES' },
    { label: 'Entidades', value: 'ENTIDADES' }
  ];

  ngOnInit(): void {
    this.initForm();
    this.cargarAnuncios();
  }

  private initForm(): void {
    this.formAnuncio = this.fb.group({
      titulo: ['', [Validators.required, Validators.maxLength(150)]],
      contenido: ['', [Validators.required]],
      fechaPublicacion: [new Date(), [Validators.required]],
      fechaExpiracion: [null],
      urgente: [false],
      audiencia: ['TODOS', [Validators.required]]
    });
  }

  cargarAnuncios(): void {
    this.loading.set(true);
    this.anuncioService.getAnunciosAdmin().subscribe({
      next: (resp) => {
        this.anuncios.set(resp);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los anuncios' });
      }
    });
  }

  abrirNuevo(): void {
    this.anuncioSeleccionado = null;
    this.formAnuncio.reset({
      fechaPublicacion: new Date(),
      urgente: false,
      audiencia: 'TODOS'
    });
    this.showModal = true;
  }

  abrirEditar(anuncio: AnuncioResponse): void {
    this.anuncioSeleccionado = anuncio;
    this.formAnuncio.patchValue({
      titulo: anuncio.titulo,
      contenido: anuncio.contenido,
      fechaPublicacion: new Date(anuncio.fechaPublicacion),
      fechaExpiracion: anuncio.fechaExpiracion ? new Date(anuncio.fechaExpiracion) : null,
      urgente: anuncio.urgente,
      audiencia: anuncio.audiencia
    });
    this.showModal = true;
  }

  guardar(): void {
    if (this.formAnuncio.invalid) {
      this.formAnuncio.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    const request: AnuncioRequest = this.formAnuncio.value;

    const obs = this.anuncioSeleccionado 
      ? this.anuncioService.actualizarAnuncio(this.anuncioSeleccionado.id, request)
      : this.anuncioService.crearAnuncio(request);

    obs.subscribe({
      next: () => {
        const msg = this.anuncioSeleccionado ? 'Anuncio actualizado' : 'Anuncio publicado';
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: msg });
        this.cargarAnuncios();
        this.showModal = false;
        this.guardando.set(false);
      },
      error: (err) => {
        this.guardando.set(false);
        const msg = err.error?.mensaje || 'Error al procesar anuncio';
        this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
      }
    });
  }

  toggleArchivo(anuncio: AnuncioResponse): void {
    const accion = anuncio.archivado ? 'desarchivar' : 'archivar';
    const msg = anuncio.archivado 
      ? `¿Estás seguro de desarchivar el anuncio "${anuncio.titulo}"? Volverá a ser visible para los usuarios.`
      : `¿Estás seguro de archivar el anuncio "${anuncio.titulo}"? Dejará de ser visible para los usuarios.`;

    this.confirmationService.confirm({
      message: msg,
      header: `Confirmar ${accion.charAt(0).toUpperCase() + accion.slice(1)}`,
      icon: anuncio.archivado ? 'pi pi-upload' : 'pi pi-box',
      acceptLabel: `Sí, ${accion}`,
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: anuncio.archivado ? 'p-button-info p-button-text' : 'p-button-warning p-button-text',
      accept: () => {
        const obs = anuncio.archivado 
          ? this.anuncioService.desarchivar(anuncio.id)
          : this.anuncioService.archivar(anuncio.id);
        
        obs.subscribe({
          next: () => {
            this.messageService.add({ 
              severity: 'info', 
              summary: 'Actualizado', 
              detail: `El anuncio ha sido ${anuncio.archivado ? 'desarchivado' : 'archivado'}` 
            });
            this.cargarAnuncios();
          }
        });
      }
    });
  }

  confirmarEliminar(anuncio: AnuncioResponse): void {
    this.confirmationService.confirm({
      message: `¿Estás seguro de ELIMINAR PERMANENTEMENTE el anuncio "${anuncio.titulo}"? Esta acción no se puede deshacer.`,
      header: 'Confirmar Eliminación',
      icon: 'pi pi-trash',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.anuncioService.eliminarAnuncio(anuncio.id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Eliminado', detail: 'Anuncio eliminado permanentemente' });
            this.cargarAnuncios();
          },
          error: (err) => {
            const msg = err.error?.mensaje || 'Error al eliminar anuncio';
            this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
          }
        });
      }
    });
  }

  getAudienciaLabel(val: string): string {
    return this.audiencias.find(a => a.value === val)?.label || val;
  }
}
