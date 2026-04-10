import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ProgressBarModule } from 'primeng/progressbar';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ModalRegistroEstudianteComponent } from '@components/modals/modal-registro-estudiante/modal-registro-estudiante.component';
import { EstudianteService, EstudianteRow } from '@services/estudiante.service';
import { AuthService } from 'feature-auth';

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
    ProgressBarModule
  ],
  providers: [DialogService],
  templateUrl: './gestion-estudiantes.component.html'
})
export class GestionEstudiantesComponent implements OnInit {
  private readonly dialogService = inject(DialogService);
  private readonly estudianteService = inject(EstudianteService);
  private readonly authService = inject(AuthService);
  private ref: DynamicDialogRef<ModalRegistroEstudianteComponent> | undefined | null;

  readonly isLoading = signal(false);
  readonly students = signal<EstudianteRow[]>([]);

  readonly stats = [
    { label: 'Estudiantes', value: 0, icon: 'pi pi-users', color: 'blue' },
    { label: 'Completados', value: 0, icon: 'pi pi-check-circle', color: 'emerald' },
    { label: 'En proceso', value: 0, icon: 'pi pi-sync', color: 'sky' },
    { label: 'Sin iniciar', value: 0, icon: 'pi pi-exclamation-circle', color: 'rose' },
  ];

  readonly periods = [
    { label: 'Periodo 2026-1', value: '2026-1' },
    { label: 'Periodo 2025-2', value: '2025-2' }
  ];

  ngOnInit() {
    this.loadEstudiantes();
  }

  loadEstudiantes() {
    const user = this.authService.currentUser();

    const entidadId = user?.['id-entidad-educativa']
      || user?.['id_ent_edu']
      || user?.['edu-id'];

    if (!entidadId) {
      console.warn('[GestionEstudiantes] Acceso denegado: El coordinador no tiene una entidad educativa asignada.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.estudianteService.getAllEstudiantes(entidadId).subscribe({
      next: (data) => {
        const currentUserId = user?.sub || user?.['user_id'];
        const studentOnlyData = data.filter(s => s.id !== currentUserId);

        this.students.set(studentOnlyData);
        this.updateStats(studentOnlyData);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('[GestionEstudiantes] Error loading students:', err);
        this.isLoading.set(false);
      }
    });
  }

  private updateStats(data: EstudianteRow[]) {
    this.stats[0].value = data.length;
    this.stats[1].value = data.filter(s => s.estado === 'Completado').length;
    this.stats[2].value = data.filter(s => s.estado === 'En progreso' || s.estado === 'Registrado').length;
    this.stats[3].value = data.filter(s => s.estado === 'Sin iniciar').length;
  }

  openRegistroModal() {
    this.ref = this.dialogService.open(ModalRegistroEstudianteComponent, {
      header: 'Registrar Nuevo Estudiante',
      width: '70%',
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      maximizable: true,
      styleClass: 'custom-dialog-glass'
    });

    this.ref?.onClose.subscribe((refresh: boolean) => {
      if (refresh) {
        this.loadEstudiantes();
      }
    });
  }
}
