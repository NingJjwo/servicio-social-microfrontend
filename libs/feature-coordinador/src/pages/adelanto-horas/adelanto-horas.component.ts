import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CoordinadorService } from '../../services/coordinador.service';
import { AdelantoHorasService } from '../../services/adelanto-horas.service';
import { SeguimientoEstudiante } from '../../models/coordinador.model';
import { AdelantoHoras } from '../../models/adelanto-horas.model';
import { MessageService } from 'primeng/api';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';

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
    SkeletonModule
  ],
  providers: [MessageService],
  templateUrl: './adelanto-horas.component.html'
})
export class AdelantoHorasComponent implements OnInit {
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly adelantoHorasService = inject(AdelantoHorasService);
  private readonly messageService = inject(MessageService);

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

  cantidadHoras: number | null = null;
  actividadesRealizadas = '';
  justificacion = '';

  ngOnInit(): void {
    this.cargarEstudiantes();
  }

  cargarEstudiantes(): void {
    this.loadingEstudiantes.set(true);
    this.coordinadorService.getSeguimiento().subscribe({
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
    this.adelantoHorasService.getAdelantosPorEstudiante(estudianteId).subscribe({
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
    if (!this.selectedStudentId() || !this.cantidadHoras || !this.actividadesRealizadas.trim() || !this.justificacion.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Campos requeridos', detail: 'Completa todos los campos del formulario' });
      return;
    }

    this.registrando.set(true);
    this.adelantoHorasService.registrarAdelanto({
      idEstudiante: this.selectedStudentId()!,
      cantidadHoras: this.cantidadHoras!,
      actividadesRealizadas: this.actividadesRealizadas.trim(),
      justificacion: this.justificacion.trim()
    }).subscribe({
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
    this.adelantoHorasService.eliminarAdelanto(adelanto.id).subscribe({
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
    this.cantidadHoras = null;
    this.actividadesRealizadas = '';
    this.justificacion = '';
  }

  formatFecha(fecha: string): string {
    return new Date(fecha).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });
  }
}
