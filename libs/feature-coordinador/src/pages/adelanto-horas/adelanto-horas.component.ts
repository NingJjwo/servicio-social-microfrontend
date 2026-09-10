import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CoordinadorService } from '../../services/coordinador.service';
import { AdelantoHorasService } from '../../services/adelanto-horas.service';
import { SeguimientoEstudiante } from '../../models/coordinador.model';
import { AdelantoHoras } from '../../models/adelanto-horas.model';
import { formatShortDate } from '@shared/utils/date-formatter.util';
import { MessageService, ConfirmationService } from 'primeng/api';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-adelanto-horas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SelectModule,
    InputNumberModule,
    InputTextModule,
    TextareaModule,
    ButtonModule,
    TableModule,
    ToastModule,
    TooltipModule,
    SkeletonModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './adelanto-horas.component.html'
})
export class AdelantoHorasComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly adelantoHorasService = inject(AdelantoHorasService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly formatShortDate = formatShortDate;

  readonly estudiantes = signal<SeguimientoEstudiante[]>([]);
  readonly studentOptions = computed(() =>
    this.estudiantes().map(e => ({
      label: `${e.nombre} (${e.horasValidadas}/${e.horasTotales}h)`,
      value: e.estudianteId
    }))
  );

  readonly selectedStudentId = signal<string | null>(null);
  readonly selectedStudent = computed(() => {
    const id = this.selectedStudentId();
    if (!id) return null;
    return this.estudiantes().find(e => e.estudianteId === id) ?? null;
  });

  readonly adelantos = signal<AdelantoHoras[]>([]);
  readonly totalAdelantos = computed(() =>
    this.adelantos().reduce((sum, a) => sum + a.cantidadHoras, 0)
  );

  readonly loadingEstudiantes = signal(true);
  readonly loadingAdelantos = signal(false);
  readonly registrando = signal(false);

  readonly cantidadHoras = signal<number | null>(null);
  readonly actividadesRealizadas = signal('');
  readonly justificacion = signal('');

  ngOnInit(): void {
    this.cargarEstudiantes();
  }

  cargarEstudiantes(): void {
    this.loadingEstudiantes.set(true);
    this.coordinadorService.getSeguimiento().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.estudiantes.set(data);
        this.loadingEstudiantes.set(false);
      },
      error: () => {
        this.loadingEstudiantes.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los estudiantes' });
      }
    });
  }

  onStudentChange(studentId: string): void {
    this.selectedStudentId.set(studentId);
    this.cargarAdelantos(studentId);
  }

  cargarAdelantos(estudianteId: string): void {
    this.loadingAdelantos.set(true);
    this.adelantoHorasService.getAdelantosPorEstudiante(estudianteId).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.adelantos.set(Array.isArray(data) ? data : []);
        this.loadingAdelantos.set(false);
      },
      error: () => {
        this.adelantos.set([]);
        this.loadingAdelantos.set(false);
      }
    });
  }

  registrar(): void {
    if (!this.selectedStudentId() || !this.cantidadHoras() || !this.actividadesRealizadas().trim() || !this.justificacion().trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Campos requeridos', detail: 'Completa todos los campos del formulario' });
      return;
    }

    this.registrando.set(true);
    this.adelantoHorasService.registrarAdelanto({
      idEstudiante: this.selectedStudentId()!,
      cantidadHoras: this.cantidadHoras()!,
      actividadesRealizadas: this.actividadesRealizadas().trim(),
      justificacion: this.justificacion().trim()
    }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Registro exitoso', detail: 'El adelanto de horas ha sido registrado' });
        this.resetForm();
        this.cargarAdelantos(this.selectedStudentId()!);
        this.registrando.set(false);
      },
      error: (err) => {
        const msg = err.error?.mensaje || 'Error al registrar el adelanto de horas';
        this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
        this.registrando.set(false);
      }
    });
  }

  eliminarAdelanto(adelanto: AdelantoHoras): void {
    this.confirmationService.confirm({
      message: '¿Estás seguro de eliminar este adelanto de horas? Esta acción no se puede deshacer.',
      header: 'Confirmar Eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.ejecutarEliminacion(adelanto),
    });
  }

  private ejecutarEliminacion(adelanto: AdelantoHoras): void {
    this.adelantoHorasService.eliminarAdelanto(adelanto.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Eliminado', detail: 'El adelanto de horas ha sido eliminado' });
        this.cargarAdelantos(this.selectedStudentId()!);
      },
      error: (err) => {
        const msg = err.error?.mensaje || 'Error al eliminar el adelanto de horas';
        this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
      }
    });
  }

  resetForm(): void {
    this.cantidadHoras.set(null);
    this.actividadesRealizadas.set('');
    this.justificacion.set('');
  }
}