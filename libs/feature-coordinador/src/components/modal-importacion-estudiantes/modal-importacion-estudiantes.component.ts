import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DynamicDialogRef } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ProgressBarModule } from 'primeng/progressbar';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { downloadBlob } from '@shared';
import { CoordinadorService } from '../../services/coordinador.service';
import { EstudianteImportResultado } from '../../models/estudiante-import.model';

@Component({
  selector: 'app-modal-importacion-estudiantes',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    ButtonModule,
    TableModule,
    ProgressBarModule,
    TooltipModule
  ],
  templateUrl: './modal-importacion-estudiantes.component.html',
})
export class ModalImportacionEstudiantesComponent {
  private readonly ref = inject(DynamicDialogRef);
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly selectedFile = signal<File | null>(null);
  readonly isUploading = signal(false);
  readonly isDownloadingTemplate = signal(false);
  readonly resultado = signal<EstudianteImportResultado | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly isDragOver = signal(false);

  readonly hayCreados = computed(() => (this.resultado()?.creados ?? 0) > 0);

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  removeFile() {
    this.selectedFile.set(null);
    this.errorMessage.set(null);
  }

  nuevaImportacion() {
    this.selectedFile.set(null);
    this.errorMessage.set(null);
    this.resultado.set(null);
  }

  getSuccessPercent(): number {
    const r = this.resultado();
    if (!r || r.filasProcesadas === 0) return 0;
    return Math.round((r.creados / r.filasProcesadas) * 100);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  descargarPlantilla() {
    this.isDownloadingTemplate.set(true);
    this.coordinadorService.descargarPlantilla().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (blob) => {
        downloadBlob(blob, 'plantilla_estudiantes.xlsx');
        this.isDownloadingTemplate.set(false);
      },
      error: () => {
        this.isDownloadingTemplate.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo descargar la plantilla de estudiantes'
        });
      }
    });
  }

  importar() {
    const file = this.selectedFile();
    if (!file) return;

    this.isUploading.set(true);
    this.errorMessage.set(null);

    this.coordinadorService.importarEstudiantes(file).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        this.resultado.set(response);
        this.isUploading.set(false);
        if (response.creados > 0) {
          this.messageService.add({
            severity: 'success',
            summary: 'Importacion Completada',
            detail: `Se crearon ${response.creados} estudiantes exitosamente`
          });
        }
      },
      error: (err) => {
        this.isUploading.set(false);
        const detail = err.error?.mensaje || err.error?.message || 'Error al procesar el archivo';
        this.errorMessage.set(detail);
      }
    });
  }

  cerrar() {
    this.ref.close(this.hayCreados());
  }

  private handleFile(file: File) {
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    const isExtensionValid = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');

    if (!validTypes.includes(file.type) && !isExtensionValid) {
      this.errorMessage.set('Formato no valido. Debe ser un archivo Excel (.xlsx o .xls)');
      this.selectedFile.set(null);
      return;
    }

    this.errorMessage.set(null);
    this.resultado.set(null);
    this.selectedFile.set(file);
  }
}
