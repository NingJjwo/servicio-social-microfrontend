import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { MessageService } from 'primeng/api';
import { forkJoin } from 'rxjs';
import { AuditoriaService } from '../../services/auditoria.service';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { FileDownloadService } from '@services/file-download/file-download.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { AuditoriaResponseDTO, PageResponse, TIPOS_CAMBIO, getTipoMeta, AuditoriaRow, FormatoExport, AuditoriaFilterState } from '../../models/auditoria.model';

@Component({
  selector: 'app-auditoria',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    TagModule,
    TooltipModule,
    SelectModule,
    DatePickerModule,
    DialogModule,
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
  readonly isExporting = signal(false);

  readonly totalElements = signal(0);
  readonly currentPage = signal(0);
  readonly pageSize = signal(20);

  readonly tiposCambio = [...TIPOS_CAMBIO];
  filtros: AuditoriaFilterState = { tipoCambio: null, idUsuario: null, fechaDesde: null, fechaHasta: null };

  detailVisible = false;
  selectedRegistro = signal<AuditoriaRow | null>(null);
  selectedUsuario = signal<Usuario | null>(null);
  isLoadingUser = signal(false);

  ngOnInit(): void {
    this.cargarRegistros();
  }

  cargarRegistros(): void {
    this.isLoading.set(true);
    this.auditoriaService
      .cargar(this.filtros, this.currentPage(), this.pageSize())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.procesarRespuesta(res),
        error: () => {
          this.mostrarError('No se pudo cargar el historial de auditoría');
          this.isLoading.set(false);
        },
      });
  }

  private procesarRespuesta(res: PageResponse<AuditoriaResponseDTO>): void {
    const content = res.content ?? [];
    this.registros.set(content.map((row) => this.completarFila(row)));
    this.totalElements.set(res.totalElements ?? 0);
    this.isLoading.set(false);
    this.completarNombresUsuariosFaltantes(content);
  }

  private completarFila(row: AuditoriaResponseDTO): AuditoriaRow {
    return { ...row, tipoMeta: getTipoMeta(row.tipoCambio), iniciales: this.getInitials(row.nombreUsuario ?? '') } as AuditoriaRow;
  }

  private completarNombresUsuariosFaltantes(content: AuditoriaResponseDTO[]): void {
    const idsFaltantes = [...new Set(content.map((r) => r.idUsuario).filter((id) => !this.usuarioService.tieneEnCache(id)))];
    if (idsFaltantes.length > 0) {
      this.completarNombresUsuarios(idsFaltantes);
    }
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

  completarNombresUsuarios(idsUsuario: string[]): void {
    const ids = [...new Set(idsUsuario)];
    if (ids.length === 0) return;

    forkJoin(ids.map((id) => this.usuarioService.getUsuario(id))).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users: Usuario[]) => {
          const nombreMap = new Map(
            ids.map((id, i) => [id, `${users[i].nombres} ${users[i].apellidos}`])
          );
          this.registros.update((regs) =>
            regs.map((r) => {
              const nombre = nombreMap.get(r.idUsuario) ?? r.nombreUsuario;
              return { ...r, nombreUsuario: nombre, iniciales: this.getInitials(nombre) };
            })
          );
        },
        error: () => { },
      });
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
    this.detailVisible = true;

    this.isLoadingUser.set(true);
    this.usuarioService.getUsuario(registro.idUsuario).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          this.selectedUsuario.set(user);
          this.isLoadingUser.set(false);
        },
        error: () => {
          this.isLoadingUser.set(false);
        },
      });
  }

  revertirCambio(registro: AuditoriaRow): void {
    this.auditoriaService.revertir(registro.id).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Reversión registrada', detail: `El cambio de ${registro.nombreUsuario} fue marcado para revertir` });
          this.cargarRegistros();
        },
        error: () => {
          this.mostrarError('No se pudo revertir el cambio');
        },
      });
  }

  exportar(formato: FormatoExport): void {
    this.isExporting.set(true);
    const filename = formato === 'pdf' ? 'auditoria.pdf' : 'auditoria.xlsx';
    this.auditoriaService.exportar(formato, this.filtros).pipe(takeUntilDestroyed(this.destroyRef))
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

  private mostrarError(detail: string): void {
    this.messageService.add({ severity: 'error', summary: 'Error', detail });
  }

  getInitials(nombre: string): string {
    return (nombre ?? 'U').split(' ').slice(0, 2).map((p) => p.charAt(0)).join('').toUpperCase();
  }
}