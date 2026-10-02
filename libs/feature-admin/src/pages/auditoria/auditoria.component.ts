import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';

import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { MessageService } from 'primeng/api';

import { AuditoriaService } from '../../services/auditoria.service';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { FileDownloadService } from '@services/file-download/file-download.service';
import { stampedFilename } from '@shared';
import { Usuario } from '@models/usuarios/usuario.model';
import { AuditoriaResponseDTO, PageResponse, AuditoriaRow, FormatoExport, AuditoriaFilterState } from '../../models/auditoria.model';
import { TIPOS_CAMBIO, getTipoMeta, hayFiltrosActivos, toFilterDTO, extractInitials, EXPORT_EXTENSIONS } from '../../utils/auditoria.utils';

const PAGE_SIZE_DEFAULT = 20;

@Component({
  selector: 'app-auditoria',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, TableModule, ButtonModule, InputTextModule,
    TagModule, TooltipModule, SelectModule, DatePickerModule, DialogModule
  ],
  templateUrl: './auditoria.component.html',
})
export class AuditoriaComponent implements OnInit {
  private readonly auditoriaService = inject(AuditoriaService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly messageService = inject(MessageService);
  private readonly fileDownloadService = inject(FileDownloadService);
  private readonly destroyRef = inject(DestroyRef);

  readonly registros = signal<AuditoriaRow[]>([]);
  readonly isLoading = signal(false);
  readonly ultimaActualizacion = signal<Date | null>(new Date());
  readonly isExporting = signal(false);

  readonly totalElements = signal(0);
  readonly currentPage = signal(0);
  readonly pageSize = signal(PAGE_SIZE_DEFAULT);

  readonly tiposCambio = [...TIPOS_CAMBIO];
  filtros: AuditoriaFilterState = { tipoCambio: null, idUsuario: null, fechaDesde: null, fechaHasta: null };

  readonly detailVisible = signal(false);
  readonly selectedRegistro = signal<AuditoriaRow | null>(null);
  readonly selectedUsuario = signal<Usuario | null>(null);
  readonly isLoadingUser = signal(false);


  ngOnInit(): void {
    this.cargarRegistros();
  }

  cargarRegistros(): void {
    this.isLoading.set(true);
    this.buildCargarRequest()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.procesarRespuesta(res),
        error: () => {
          this.mostrarError('No se pudo cargar el historial de auditoría');
          this.isLoading.set(false);
        },
      });
  }

  onPageChange(event: TableLazyLoadEvent): void {
    const rows = event.rows ?? this.pageSize();
    const first = event.first ?? 0;
    if (rows !== this.pageSize()) {
      this.pageSize.set(rows);
      this.currentPage.set(0);
    } else {
      this.currentPage.set(Math.floor(first / rows));
    }
    this.cargarRegistros();
  }

  aplicarFiltros(): void {
    this.currentPage.set(0);
    this.cargarRegistros();
  }

  limpiarFiltros(): void {
    this.filtros = { tipoCambio: null, idUsuario: null, fechaDesde: null, fechaHasta: null };
    this.currentPage.set(0);
    this.cargarRegistros();
  }

  verDetalle(registro: AuditoriaRow): void {
    this.selectedRegistro.set(registro);
    this.selectedUsuario.set(null);
    this.detailVisible.set(true);
    this.cargarUsuarioDetalle(registro.idUsuario);
  }

  cerrarDetalle(): void {
    this.detailVisible.set(false);
  }

  revertirCambio(registro: AuditoriaRow): void {
    this.auditoriaService.revertir(registro.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Reversión registrada',
            detail: `El cambio de ${registro.nombreUsuario} fue marcado para revertir`
          });
          this.cargarRegistros();
        },
        error: () => this.mostrarError('No se pudo revertir el cambio'),
      });
  }

  exportar(formato: FormatoExport): void {
    this.isExporting.set(true);
    const filename = stampedFilename('auditoria', EXPORT_EXTENSIONS[formato]);

    this.auditoriaService.exportar(formato, toFilterDTO(this.filtros))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          this.fileDownloadService.descargar(blob, filename);
          this.isExporting.set(false);
        },
        error: () => {
          this.mostrarError('No se pudo exportar el archivo');
          this.isExporting.set(false);
        },
      });
  }

  private buildCargarRequest(): Observable<PageResponse<AuditoriaResponseDTO>> {
    return hayFiltrosActivos(this.filtros)
      ? this.auditoriaService.filtrar(toFilterDTO(this.filtros), this.currentPage(), this.pageSize())
      : this.auditoriaService.listar(this.currentPage(), this.pageSize());
  }

  private procesarRespuesta(res: PageResponse<AuditoriaResponseDTO>): void {
    const content = res.content ?? [];
    this.registros.set(content.map((row) => this.buildRow(row)));
    this.totalElements.set(res.totalElements ?? 0);
    this.isLoading.set(false);
    this.ultimaActualizacion.set(new Date());
    this.resolverNombresUsuarios(this.extraerIdsUnicos(content));
  }

  private buildRow(row: AuditoriaResponseDTO): AuditoriaRow {
    return {
      ...row,
      tipoMeta: getTipoMeta(row.tipoCambio),
      iniciales: extractInitials(row.nombreUsuario ?? '')
    } as AuditoriaRow;
  }

  private extraerIdsUnicos(content: AuditoriaResponseDTO[]): string[] {
    return [...new Set(content.map((r) => r.idUsuario))];
  }

  private resolverNombresUsuarios(ids: string[]): void {
    if (ids.length === 0) return;
    forkJoin(ids.map((id) => this.usuarioService.getUsuario(id)))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => this.aplicarNombresARegistros(this.buildNombreMap(ids, users)),
        error: () => this.mostrarError('No se pudieron cargar los nombres de usuario'),
      });
  }

  private buildNombreMap(ids: string[], users: Usuario[]): Map<string, string> {
    return new Map(ids.map((id, i) => [id, `${users[i].nombres} ${users[i].apellidos}`]));
  }

  private aplicarNombresARegistros(nombreMap: Map<string, string>): void {
    this.registros.update((regs) => regs.map((r) => {
      const nombre = nombreMap.get(r.idUsuario) ?? r.nombreUsuario;
      return { ...r, nombreUsuario: nombre, iniciales: extractInitials(nombre) };
    }));
  }

  private cargarUsuarioDetalle(idUsuario: string): void {
    this.isLoadingUser.set(true);
    this.usuarioService.getUsuario(idUsuario)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          this.selectedUsuario.set(user);
          this.isLoadingUser.set(false);
        },
        error: () => {
          this.isLoadingUser.set(false);
          this.mostrarError('No se pudo cargar la información del usuario');
        },
      });
  }

  private mostrarError(detail: string): void {
    this.messageService.add({ severity: 'error', summary: 'Error', detail });
  }
}