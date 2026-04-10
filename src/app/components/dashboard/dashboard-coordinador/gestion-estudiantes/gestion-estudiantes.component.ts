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
import { EstudianteService, EstudianteRow } from '@services/estudiante.service';
import { UsuarioService } from '@services/usuario.service';
import { AuthService } from 'feature-auth';
import { switchMap, catchError, of, filter } from 'rxjs';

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
    const user = this.authService.currentUser();
    const userId = user?.['ss-id'];

    if (!userId) {
      console.warn('[GestionEstudiantes] Acceso denegado: No se encontró el ID del usuario en el token.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.usuarioService.getUsuario(userId).pipe(
      filter(profile => !!profile.entidadEducativa),
      switchMap(profile => this.estudianteService.getAllEstudiantes(profile.entidadEducativa!)),
      catchError(err => {
        console.error('[GestionEstudiantes] Error fetching user or students:', err);
        this.isLoading.set(false);
        return of([] as EstudianteRow[]);
      })
    ).subscribe({
      next: (data) => {
        const studentOnlyData = data.filter(s => s.id !== userId);
        this.students.set(studentOnlyData);
        this.updateStats(studentOnlyData);
        this.isLoading.set(false);
      }
    });
  }

  private updateStats(data: EstudianteRow[]) {
    const totalHours = data.reduce((acc, curr) => {
      const hours = parseInt(curr.horas.split('/')[0]) || 0;
      return acc + hours;
    }, 0);

    const updatedStats = this.stats().map((stat, index) => {
      if (index === 0) return { ...stat, value: data.length };
      if (index === 1) return { ...stat, value: totalHours };
      if (index === 2) return { ...stat, value: 4 }; // Mock inscriptions
      if (index === 3) return { ...stat, value: 8 }; // Mock pending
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
