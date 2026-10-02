import { Component, DestroyRef, inject, signal, computed, OnInit } from '@angular/core';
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
  EstadoEntidadSeverity,
  estadoLabelOf,
  estadoSeverityOf
} from '@models/entidades/entidad-estado.util';

type StatCard = {
  label: string;
  icon: string;
  color: string;
  value: number;
};

type RejectDialog = {
  id: string;
  mode: 'suspender' | 'rechazar';
};

const STAT_CARD_CONFIG: { label: string; icon: string; color: string; estado: EstadoEntidad }[] = [
  { label: 'Pendientes', icon: 'pi pi-clock', color: 'rose', estado: EstadoEntidad.PENDIENTE_VALIDACION },
  { label: 'Activas', icon: 'pi pi-check-circle', color: 'emerald', estado: EstadoEntidad.ACTIVA },
  { label: 'Rechazadas', icon: 'pi pi-times-circle', color: 'slate', estado: EstadoEntidad.RECHAZADA }
];

const STAT_COLOR_CLASSES: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  slate: 'bg-slate-50 text-slate-600'
};

function buildStats(entities: Entidad[]): StatCard[] {
  const counts = new Map<EstadoEntidad, number>();
  for (const entity of entities) {
    counts.set(entity.estado, (counts.get(entity.estado) ?? 0) + 1);
  }
  return STAT_CARD_CONFIG.map(({ label, icon, color, estado }) => ({
    label,
    icon,
    color,
    value: counts.get(estado) ?? 0
  }));
}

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

  readonly estadoSeverity = estadoSeverityOf;
  readonly estadoLabel = estadoLabelOf;
  readonly statColorClass = (color: string): string => STAT_COLOR_CLASSES[color] ?? STAT_COLOR_CLASSES['slate'];

  readonly isLoading = signal(false);
  readonly isMutating = signal(false);
  readonly entities = signal<Entidad[]>([]);
  readonly ultimaActualizacion = signal<Date | null>(new Date());
  readonly stats = computed(() => buildStats(this.entities()));

  readonly rejectDialog = signal<RejectDialog | null>(null);
  readonly isRejectModalVisible = computed(() => this.rejectDialog() !== null);
  readonly isSuspensionMode = computed(() => this.rejectDialog()?.mode === 'suspender');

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
      this.isLoading.set(false);
      this.ultimaActualizacion.set(new Date());
    });
  }

  private runAction(
    action$: Observable<unknown>,
    severity: EstadoEntidadSeverity,
    summary: string,
    detail: string,
    onSuccess?: () => void
  ) {
    this.isMutating.set(true);
    action$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isMutating.set(false);
        this.messageService.add({ severity, summary, detail });
        onSuccess?.();
        this.loadEntities();
      },
      error: () => {
        this.isMutating.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo procesar la solicitud' });
      }
    });
  }

  aprobar(id: string) {
    this.runAction(this.entidadService.aprobar(id), 'success', 'Aprobada', 'Entidad activada correctamente');
  }

  openRejectDialog(id: string, mode: RejectDialog['mode']) {
    this.rejectDialog.set({ id, mode });
  }

  reactivar(id: string) {
    this.runAction(this.entidadService.reactivar(id), 'success', 'Reactivada', 'Acceso restablecido');
  }

  confirmRejection(motivo: string) {
    const dialog = this.rejectDialog();
    if (!dialog) return;

    const suspensionMode = dialog.mode === 'suspender';
    const action$ = suspensionMode
      ? this.entidadService.suspender(dialog.id, motivo)
      : this.entidadService.rechazar(dialog.id, motivo);

    this.runAction(
      action$,
      'warn',
      'Estado Actualizado',
      suspensionMode ? 'Entidad suspendida' : 'Entidad rechazada',
      () => this.rejectDialog.set(null)
    );
  }

  closeRejectDialog() {
    this.rejectDialog.set(null);
  }

  viewDocument(url: string) {
    if (url) window.open(url, '_blank');
  }
}
