import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Tooltip } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';

import { catchError, of } from 'rxjs';

import { RechazoModalComponent } from '@shared/components/rechazo-modal/rechazo-modal.component';
import { EntidadService } from '@services/entidades/entidad.service';
import { Entidad, EstadoEntidad } from '@models/entidades/entidad.model';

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
  private readonly entidadService = inject(EntidadService);
  private readonly messageService = inject(MessageService);

  readonly isLoading = signal(false);
  readonly entities = signal<Entidad[]>([]);

  readonly stats = signal([
    { label: 'Pendientes', value: 0, icon: 'pi pi-clock', color: 'rose' },
    { label: 'Activas', value: 0, icon: 'pi pi-check-circle', color: 'emerald' },
    { label: 'Rechazadas', value: 0, icon: 'pi pi-times-circle', color: 'slate' },
  ]);

  ngOnInit() {
    this.loadEntities();
  }

  loadEntities() {
    this.isLoading.set(true);
    this.entidadService.getAll().pipe(
      catchError(() => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el listado' });
        return of({ data: [] });
      })
    ).subscribe((response: any) => {
      const data = Array.isArray(response) ? response : (response?.data || []);
      
      data.unshift({
        id: '00000000-0000-0000-0000-000000000000',
        nombre: 'FUNDACIÓN PENDIENTE (MOCK)',
        nit: '900.123.456-7',
        representanteLegal: 'CARLOS PRUEBAS',
        estado: 'PENDIENTE_VALIDACION',
        urlConvenio: 'mock-url',
        urlCertificados: 'mock-url',
        municipio: { nombre: 'BOGOTÁ' }
      });
      data.unshift({
        id: '11111111-1111-1111-1111-111111111111',
        nombre: 'ENTIDAD ACTIVA (MOCK)',
        nit: '800.555.444-2',
        representanteLegal: 'ANA ACTIVA',
        estado: 'ACTIVA',
        urlConvenio: 'mock-url',
        urlCertificados: 'mock-url',
        municipio: { nombre: 'MEDELLÍN' }
      });

      this.entities.set(data);
      this.updateStats(data);
      this.isLoading.set(false);
    });
  }

  private updateStats(data: Entidad[]) {
    if (!data) return;
    const p = data.filter(e => e?.estado === EstadoEntidad.PENDIENTE_VALIDACION).length;
    const a = data.filter(e => e?.estado === EstadoEntidad.ACTIVA).length;
    const r = data.filter(e => e?.estado === EstadoEntidad.RECHAZADA).length;

    this.stats.set([
      { label: 'Pendientes', value: p, icon: 'pi pi-clock', color: 'rose' },
      { label: 'Activas', value: a, icon: 'pi pi-check-circle', color: 'emerald' },
      { label: 'Rechazadas', value: r, icon: 'pi pi-times-circle', color: 'slate' },
    ]);
  }

  aprobar(id: string) {
    if (id === '00000000-0000-0000-0000-000000000000') {
      this.messageService.add({ severity: 'success', summary: 'Simulación', detail: 'Entidad mock aprobada correctamente' });
      this.entities.update(list => list.map(e => e.id === id ? { ...e, estado: EstadoEntidad.ACTIVA } : e));
      return;
    }
    this.entidadService.aprobar(id).subscribe(() => {
      this.messageService.add({ severity: 'success', summary: 'Aprobada', detail: 'Entidad activada correctamente' });
      this.loadEntities();
    });
  }

  isRejectModalVisible = false;
  isSuspensionMode = false;
  private selectedEntityId = '';

  rechazar(id: string) {
    this.selectedEntityId = id;
    this.isRejectModalVisible = true;
  }

  suspender(id: string) {
    this.selectedEntityId = id;
    this.isSuspensionMode = true;
    this.isRejectModalVisible = true;
  }

  reactivar(id: string) {
    if (id === '11111111-1111-1111-1111-111111111111') {
      this.messageService.add({ severity: 'success', summary: 'Simulación', detail: 'Entidad mock reactivada' });
      this.entities.update(list => list.map(e => e.id === id ? { ...e, estado: EstadoEntidad.ACTIVA } : e));
      return;
    }
    this.entidadService.reactivar(id).subscribe(() => {
      this.messageService.add({ severity: 'success', summary: 'Reactivada', detail: 'Acceso restablecido' });
      this.loadEntities();
    });
  }

  confirmRejection(motivo: string) {
    const isMock = this.selectedEntityId.startsWith('00000000') || this.selectedEntityId.startsWith('11111111');
    if (isMock) {
      const msg = this.isSuspensionMode ? 'Suspensión mock: ' : 'Rechazo mock: ';
      this.messageService.add({ severity: 'warn', summary: 'Simulación', detail: msg + motivo });
      
      this.entities.update(list => list.map(e => {
        if (e.id === this.selectedEntityId) {
          return { ...e, estado: this.isSuspensionMode ? EstadoEntidad.SUSPENDIDA : EstadoEntidad.RECHAZADA };
        }
        return e;
      }));

      this.isRejectModalVisible = false;
      this.isSuspensionMode = false;
      return;
    }

    const action$ = this.isSuspensionMode 
      ? this.entidadService.suspender(this.selectedEntityId, motivo)
      : this.entidadService.rechazar(this.selectedEntityId, motivo);

    action$.subscribe(() => {
      const detail = this.isSuspensionMode ? 'Entidad suspendida' : 'Entidad rechazada';
      this.messageService.add({ severity: 'warn', summary: 'Estado Actualizado', detail });
      this.isRejectModalVisible = false;
      this.isSuspensionMode = false;
      this.loadEntities();
    });
  }

  viewDocument(url: string) {
    if (url) window.open(url, '_blank');
  }

  getStatusColor(estado: EstadoEntidad): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (estado) {
      case EstadoEntidad.ACTIVA: return 'success';
      case EstadoEntidad.PENDIENTE_VALIDACION: return 'warn';
      case EstadoEntidad.RECHAZADA: return 'danger';
      case EstadoEntidad.SUSPENDIDA: return 'secondary';
      default: return 'info';
    }
  }
}
