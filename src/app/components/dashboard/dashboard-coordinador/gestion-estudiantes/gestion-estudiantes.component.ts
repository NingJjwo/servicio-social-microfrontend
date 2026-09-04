import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ProgressBarModule } from 'primeng/progressbar';
import { TooltipModule } from 'primeng/tooltip';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ModalRegistroEstudianteComponent } from '@components/modals/modal-registro-estudiante/modal-registro-estudiante.component';
import { ModalImportacionEstudiantesComponent } from '@components/modals/modal-importacion-estudiantes/modal-importacion-estudiantes.component';
import { EstudianteService, EstudianteRow } from '@services/estudiante.service';
import { CoordinadorService } from '@services/coordinador.service';
import { SeguimientoEstudiante } from '@models/coordinador.model';
import { UsuarioService } from '@services/usuario.service';
import { AuthService } from 'feature-auth';
import { catchError, of, map } from 'rxjs';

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
    TagModule,
    ProgressBarModule,
    TooltipModule
  ],
  providers: [DialogService],
  templateUrl: './gestion-estudiantes.component.html'
})
export class GestionEstudiantesComponent implements OnInit {
  private readonly dialogService = inject(DialogService);
  private readonly estudianteService = inject(EstudianteService);
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly authService = inject(AuthService);
  private ref: DynamicDialogRef<ModalRegistroEstudianteComponent> | undefined | null;

  readonly isLoading = signal(false);
  readonly students = signal<EstudianteRow[]>([]);

  readonly stats = signal([
    { label: 'Estudiantes', value: 0, icon: 'pi pi-users', color: 'purple' },
    { label: 'Horas Totales', value: 0, icon: 'pi pi-clock', color: 'emerald' },
    { label: 'Inscripciones', value: 3, icon: 'pi pi-file-edit', color: 'indigo' },
    { label: 'Pendientes', value: 12, icon: 'pi pi-exclamation-circle', color: 'rose' },
  ]);

  readonly periods = [
    { label: 'Periodo 2026-1', value: '2026-1' },
    { label: 'Periodo 2025-2', value: '2025-2' }
  ];

  readonly statusOptions = [
    { label: 'Todos los estados', value: null },
    { label: 'Registrado', value: 'Registrado' },
    { label: 'En proceso', value: 'En proceso' },
    { label: 'Completado', value: 'Completado' },
    { label: 'Inactivo', value: 'Inactivo' }
  ];

  readonly gradeOptions = [
    { label: 'Todos los grados', value: null },
    { label: '10º Grado', value: '10º Grado' },
    { label: '11º Grado', value: '11º Grado' }
  ];

  ngOnInit() {
    this.loadEstudiantes();
  }

  loadEstudiantes() {
    this.isLoading.set(true);

    this.coordinadorService.getSeguimiento().pipe(
      map(data => data.map(est => this.mapToEstudianteRow(est))),
      catchError(err => {
        console.error('[GestionEstudiantes] Error fetching tracking data:', err);
        return of([] as EstudianteRow[]);
      })
    ).subscribe({
      next: (data) => {
        this.students.set(data);
        this.updateStats(data);
        this.isLoading.set(false);
      }
    });
  }

  private mapToEstudianteRow(est: SeguimientoEstudiante): EstudianteRow {
    return {
      id: est.estudianteId,
      identificacion: '',
      tipoIdentificacion: '',
      nombres: est.nombre,
      apellidos: '',
      correo: '',
      telefono: '',
      direccion: '',
      activo: true,
      curso: est.grado || 'Por asignar',
      entidad: est.entidadNombre || 'Sin asignar',
      horas: `${est.horasValidadas}/${est.horasTotales}`,
      progreso: est.porcentajeProgreso,
      estado: est.estado,
      color: this.getColorByEstado(est.estado)
    };
  }

  private getColorByEstado(estado: string): string {
    switch (estado) {
      case 'Completado': return 'emerald';
      case 'En proceso': return 'amber';
      case 'Sin iniciar': return 'rose';
      case 'Asignado': return 'sky';
      default: return 'slate';
    }
  }

  private updateStats(data: EstudianteRow[]) {
    const totalHours = data.reduce((acc, curr) => {
      const hours = parseInt(curr.horas.split('/')[0]) || 0;
      return acc + hours;
    }, 0);

    const updatedStats = this.stats().map((stat, index) => {
      if (index === 0) return { ...stat, value: data.length };
      if (index === 1) return { ...stat, value: totalHours };
      if (index === 2) return { ...stat, value: 4 }; 
      if (index === 3) return { ...stat, value: 8 }; 
      return stat;
    });

    this.stats.set(updatedStats);
  }

  exportToCSV(dt: any) {
    dt.exportCSV();
  }

  onFilter(dt: any, value: any, field: string) {
    dt.filter(value, field, 'equals');
  }

  openRegistroModal() {
    this.ref = this.dialogService.open(ModalRegistroEstudianteComponent, {
      header: 'Registrar Nuevo Estudiante',
      width: '70%',
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      draggable: false,
      resizable: false,
      maximizable: true,
      styleClass: 'custom-dialog-glass'
    });

    this.ref?.onClose.subscribe((refresh: boolean) => {
      if (refresh) {
        this.loadEstudiantes();
      }
    });
  }

  openImportarModal() {
    const importRef = this.dialogService.open(ModalImportacionEstudiantesComponent, {
      header: 'Cargar Estudiantes',
      width: '640px',
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      draggable: false,
      resizable: false,
      styleClass: 'custom-dialog-glass'
    });

    importRef?.onClose.subscribe((refresh: boolean) => {
      if (refresh) {
        this.loadEstudiantes();
      }
    });
  }
}
