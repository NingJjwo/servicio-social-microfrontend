import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoordinadorService } from '../../services/coordinador.service';
import { DetalleEstudiante } from '../../models/coordinador.model';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { AvatarModule } from 'primeng/avatar';

@Component({
  selector: 'app-detalle-estudiante',
  standalone: true,
  imports: [
    CommonModule,
    DialogModule,
    TableModule,
    TagModule,
    DividerModule,
    AvatarModule
  ],
  templateUrl: './detalle-estudiante.component.html'
})
export class DetalleEstudianteComponent {
  private readonly coordinadorService = inject(CoordinadorService);

  readonly visible = signal(false);
  readonly loading = signal(false);
  readonly detalle = signal<DetalleEstudiante | null>(null);

  open(estudianteId: string) {
    this.visible.set(true);
    this.loading.set(true);
    this.coordinadorService.getDetalleEstudiante(estudianteId).subscribe({
      next: (data) => {
        this.detalle.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  getSeverity(estado: string): 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast' {
    switch (estado.toLowerCase()) {
      case 'validado': return 'success';
      case 'pendiente': return 'warn';
      case 'rechazado': return 'danger';
      default: return 'secondary';
    }
  }
}
