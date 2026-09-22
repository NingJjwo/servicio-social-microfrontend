import { Component, computed, inject, resource, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { lastValueFrom } from 'rxjs';
import { CoordinadorService } from '../../services/coordinador.service';
import { DetalleEstudiante } from '../../models/coordinador.model';
import { getSeverity } from '../../utils/estado-actividad.utils';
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
  readonly selectedId = signal<string | null>(null);
  readonly getSeverity = getSeverity;

  readonly detalleResource = resource({
    params: () => this.selectedId(),
    loader: ({ params }) => {
      if (!params) return Promise.resolve(undefined);
      return lastValueFrom(this.coordinadorService.getDetalleEstudiante(params));
    }
  });

  readonly loading = this.detalleResource.isLoading;
  readonly detalle = computed<DetalleEstudiante | undefined>(() => this.detalleResource.value());

  readonly errorMessage = computed<string | null>(() =>
    this.detalleResource.status() === 'error' ? 'No se pudo cargar el detalle del estudiante.' : null
  );

  open(estudianteId: string): void {
    this.selectedId.set(estudianteId);
    this.visible.set(true);
  }

  onHide(): void {
    this.visible.set(false);
    this.selectedId.set(null);
  }
}