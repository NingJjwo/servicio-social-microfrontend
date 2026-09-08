import { Component, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { Observable } from 'rxjs';
import { catchError, of } from 'rxjs';

import { RechazoModalComponent } from '@shared/components/rechazo-modal/rechazo-modal.component';
import { EntidadService } from '@services/entidades/entidad.service';
import { Entidad, EstadoEntidad } from '@models/entidades/entidad.model';
import {
  ENTIDAD_ESTADO_LABEL,
  ENTIDAD_ESTADO_SEVERITY,
  EstadoEntidadSeverity
} from '@models/entidades/entidad-estado.util';

type StatCardConfig = {
  label: string;
  icon: string;
  color: string;
  estado: EstadoEntidad;
};

const STAT_CARD_CONFIG: StatCardConfig[] = [
  { label: 'Pendientes', icon: 'pi pi-clock', color: 'rose', estado: EstadoEntidad.PENDIENTE_VALIDACION },
  { label: 'Activas', icon: 'pi pi-check-circle', color: 'emerald', estado: EstadoEntidad.ACTIVA },
  { label: 'Rechazadas', icon: 'pi pi-times-circle', color: 'slate', estado: EstadoEntidad.RECHAZADA }
];

@Component({
  selector: 'app-gestion-entidades',
  standalone: true,
  imports: [
    CommonModule,
    TableModule,
    Button,
    Tag,
    Tooltip,
    Toast,
    RechazoModalComponent,
    FormsModule
  ],
  providers: [MessageService],
  templateUrl: './gestion-entidades.component.html'
})
export class GestionEntidadesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly entidadService = inject(EntidadService);
  private readonly messageService = inject(MessageService);

  readonly estadoSeverity = ENTIDAD_ESTADO_SEVERITY;
  readonly estadoLabel = ENTIDAD_ESTADO_LABEL;

  estadoSeverityOf(estado: EstadoEntidad): EstadoEntidadSeverity {
    return ENTIDAD_ESTADO_SEVERITY[estado] ?? 'secondary';
  }

  estadoLabelOf(estado: EstadoEntidad): string {
    return ENTIDAD_ESTADO_LABEL[estado] ?? estado;
  }

  readonly isLoading = signal(false);
  readonly entities = signal<Entidad[]>([]);
  readonly stats = signal(STAT_CARD_CONFIG.map(({ label, icon, color }) => ({ label, value: 0, icon, color })));

  readonly isRejectModalVisible = signal(false);
  readonly isSuspensionMode = signal(false);
  private selectedEntityId = '';

  ngOnInit() {
    this.loadEntities();
  }

  loadEntities() {
    this.isLoading.set(true);
    this.entidadService.getAll().pipe(
      takeUntilDestroyed(this.destroyRef),
      catchError(() => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el listado' });
        return of([]);
      })
    ).subscribe((entities: Entidad[]) => {
      this.entities.set(entities);
      this.updateStats(entities);
      this.isLoading.set(false);
    });
  }

  private updateStats(entities: Entidad[]) {
    const counts = new Map<EstadoEntidad, number>();
    for (const entity of entities) {
      counts.set(entity.estado, (counts.get(entity.estado) ?? 0) + 1);
    }
    this.stats.update(current => current.map((card, index) => ({
      ...card,
      value: counts.get(STAT_CARD_CONFIG[index].estado) ?? 0
    })));
  }

  private runAction(
    action$: Observable<unknown>,
    severity: EstadoEntidadSeverity,
    summary: string,
    detail: string,
    onSuccess?: () => void
  ) {
    action$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.messageService.add({ severity, summary, detail });
        onSuccess?.();
        this.loadEntities();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo procesar la solicitud' });
      }
    });
  }

  aprobar(id: string) {
    this.runAction(this.entidadService.aprobar(id), 'success', 'Aprobada', 'Entidad activada correctamente');
  }

  rechazar(id: string) {
    this.selectedEntityId = id;
    this.isSuspensionMode.set(false);
    this.isRejectModalVisible.set(true);
  }

  suspender(id: string) {
    this.selectedEntityId = id;
    this.isSuspensionMode.set(true);
    this.isRejectModalVisible.set(true);
  }

  reactivar(id: string) {
    this.runAction(this.entidadService.reactivar(id), 'success', 'Reactivada', 'Acceso restablecido');
  }

  confirmRejection(motivo: string) {
    const suspensionMode = this.isSuspensionMode();
    const action$ = suspensionMode
      ? this.entidadService.suspender(this.selectedEntityId, motivo)
      : this.entidadService.rechazar(this.selectedEntityId, motivo);

    this.runAction(
      action$,
      'warn',
      'Estado Actualizado',
      suspensionMode ? 'Entidad suspendida' : 'Entidad rechazada',
      () => {
        this.isRejectModalVisible.set(false);
        this.isSuspensionMode.set(false);
      }
    );
  }

  viewDocument(url: string) {
    if (url) window.open(url, '_blank');
  }
}
