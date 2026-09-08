import { Component, DestroyRef, OnInit, Type, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { Table, TableModule } from 'primeng/table';
import { ProgressBarModule } from 'primeng/progressbar';
import { TooltipModule } from 'primeng/tooltip';
import { DialogService } from 'primeng/dynamicdialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { MessageService, ConfirmationService } from 'primeng/api';
import { catchError, of } from 'rxjs';

import { ModalRegistroEstudianteComponent } from '../modal-registro-estudiante/modal-registro-estudiante.component';
import { ModalImportacionEstudiantesComponent } from '../modal-importacion-estudiantes/modal-importacion-estudiantes.component';
import { DetalleEstudianteComponent } from '../detalle-estudiante/detalle-estudiante.component';

import { CoordinadorService } from '../../services/coordinador.service';
import { GradoService } from '../../services/grado.service';
import { SeguimientoEstudiante } from '../../models/coordinador.model';
import { CertificadoService } from '@services/certificados/certificado.service';
import { TRACKING_STATUS_OPTIONS, trackingSeverity, barSeverity } from '../../utils/estado-seguimiento.utils';

interface StatsCard {
  label: string;
  value: number;
  icon: string;
  color: string;
}

type StatCardConfig = Omit<StatsCard, 'value'>;

const STAT_CARD_CONFIG: StatCardConfig[] = [
  { label: 'Estudiantes', icon: 'pi pi-users', color: 'purple' },
  { label: 'Horas Totales', icon: 'pi pi-clock', color: 'emerald' },
  { label: 'Inscripciones', icon: 'pi pi-file-edit', color: 'indigo' },
  { label: 'Pendientes', icon: 'pi pi-exclamation-circle', color: 'rose' }
];

@Component({
  selector: 'app-gestion-estudiantes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TableModule,
    ProgressBarModule,
    TooltipModule,
    ConfirmDialogModule,
    ToastModule,
    DetalleEstudianteComponent
  ],
  providers: [DialogService, ConfirmationService, MessageService],
  templateUrl: './gestion-estudiantes.component.html'
})
export class GestionEstudiantesComponent implements OnInit {
  private readonly dialogService = inject(DialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly gradoService = inject(GradoService);
  private readonly certificadoService = inject(CertificadoService);
  private readonly detalleModal = viewChild.required<DetalleEstudianteComponent>('detalleModal');

  readonly students = signal<SeguimientoEstudiante[]>([]);
  readonly isLoading = signal(false);

  readonly gradoSeleccionado = signal<string | null>(null);
  readonly busqueda = signal<string>('');
  readonly gradosRaw = signal<{ label: string; value: string | null }[]>([]);
  readonly statusOptions = TRACKING_STATUS_OPTIONS;
  readonly trackingSeverity = trackingSeverity;
  readonly barSeverity = barSeverity;

  readonly grados = computed(() => {
    const raw = this.gradosRaw();
    if (raw.length === 0) return [];
    return [{ label: 'Todos los grados', value: null }, ...raw];
  });

  readonly stats = computed<StatsCard[]>(() => {
    const data = this.students();
    const values = [
      data.length,
      data.reduce((acc, curr) => acc + curr.horasValidadas, 0),
      data.filter(est => est.estado === 'Iniciado').length,
      data.filter(est => est.estado !== 'Finalizado').length
    ];

    return STAT_CARD_CONFIG.map((config, index) => ({
      ...config,
      value: values[index]
    }));
  });

  ngOnInit() {
    this.loadGrados();
    this.loadEstudiantes();
  }

  loadGrados() {
    this.gradoService.getGrados().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.gradosRaw.set(data.map(g => ({ label: g.nombre, value: g.nombre })));
      }
    });
  }

  loadEstudiantes() {
    this.isLoading.set(true);

    this.coordinadorService.getSeguimiento(this.gradoSeleccionado() || undefined, this.busqueda())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError(() => of([] as SeguimientoEstudiante[]))
      )
      .subscribe({
        next: (data) => {
          this.students.set(data);
          this.isLoading.set(false);
        }
      });
  }

  exportToCSV() {
    const separator = ',';
    const escapeCell = (cell: string | number) => `"${String(cell).replace(/"/g, '""')}"`;
    const headers = ['N°', 'Estudiante', 'Entidad Asignada', 'Curso / Grado', 'Horas', 'Progreso', 'Estado'];
    const lines = [
      headers.join(separator),
      ...this.students().map((est, index) => [
        index + 1,
        est.nombre,
        est.entidadNombre || 'Sin asignar',
        est.grado || 'Por asignar',
        `${est.horasValidadas}/${est.horasTotales}`,
        `${est.porcentajeProgreso}%`,
        est.alertaCritica ? 'Alerta Crítica' : est.estado
      ].map(escapeCell).join(separator))
    ];

    this.downloadCSV(lines.join('\n'));
  }

  private downloadCSV(csv: string) {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seguimiento_estudiantes_${new Date().toLocaleDateString('es-CO')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  onFilter(dt: Table, value: string | null, field: string) {
    dt.filter(value, field, 'equals');
  }

  resetFilters(dt: Table) {
    dt.reset();
    this.gradoSeleccionado.set(null);
    this.busqueda.set('');
    this.loadEstudiantes();
  }

  verBitacora(id: string) {
    this.detalleModal().open(id);
  }

  validarCertificado(id: string) {
    this.confirmationService.confirm({
      message: '¿Confirma que desea validar el certificado y finalizar el servicio social de este estudiante? Esta acción no se puede deshacer.',
      header: 'Confirmar validación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, validar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger p-button-text',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',
      accept: () => this.ejecutarValidacion(id)
    });
  }

  private ejecutarValidacion(id: string) {
    this.certificadoService.validarCertificado(id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Certificado Validado', detail: 'El certificado fue validado y el servicio social finalizado' });
        this.loadEstudiantes();
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo validar el certificado' })
    });
  }

  openRegistroModal() {
    this.openDialog(ModalRegistroEstudianteComponent, 'Registrar Nuevo Estudiante', '70%');
  }

  openImportarModal() {
    this.openDialog(ModalImportacionEstudiantesComponent, 'Cargar Estudiantes', '640px');
  }

  private openDialog<T>(content: Type<T>, header: string, width: string) {
    const ref = this.dialogService.open(content, {
      header,
      width,
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      draggable: false,
      resizable: false,
      maximizable: true,
      styleClass: 'custom-dialog-glass'
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((refresh: boolean) => {
      if (refresh) {
        this.loadEstudiantes();
      }
    });
  }
}