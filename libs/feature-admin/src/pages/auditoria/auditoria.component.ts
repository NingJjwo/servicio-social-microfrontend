import {
  Component,
  inject,
  OnInit,
  signal,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule }      from '@angular/common';
import { FormsModule }       from '@angular/forms';
import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { ButtonModule }      from 'primeng/button';
import { InputTextModule }   from 'primeng/inputtext';
import { TagModule }         from 'primeng/tag';
import { TooltipModule }     from 'primeng/tooltip';
import { SelectModule }      from 'primeng/select';
import { DatePickerModule }  from 'primeng/datepicker';
import { DialogModule }      from 'primeng/dialog';
import { MessageService }    from 'primeng/api';
import { AuditoriaService }  from '../../services/auditoria.service';
import { UsuarioService }    from '@services/usuarios/usuario.service';
import { Usuario }           from '@models/usuarios/usuario.model';
import {
  AuditoriaResponseDTO,
  AuditoriaFilterDTO,
  PageResponse,
  TIPOS_CAMBIO,
} from '../../models/auditoria.model';

@Component({
  selector: 'app-auditoria',
  standalone: true,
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
  private readonly usuarioService   = inject(UsuarioService);
  private readonly messageService   = inject(MessageService);
  private readonly cdr              = inject(ChangeDetectorRef);

  // ── State ──────────────────────────────────────────────
  readonly registros    = signal<AuditoriaResponseDTO[]>([]);
  readonly isLoading    = signal(false);
  readonly isExporting  = signal(false);

  // Paginación
  totalElements = 0;
  currentPage   = 0;
  pageSize      = 20;

  // Filtros
  readonly tiposCambio = [...TIPOS_CAMBIO];  // spread para que sea mutable (p-select requiere any[])
  filtros: AuditoriaFilterDTO = {};
  selectedTipo: string | null = null;
  fechaDesde: Date | null = null;
  fechaHasta: Date | null = null;
  idUsuarioFiltro = '';

  // Detalle dialog
  detailVisible    = false;
  selectedRegistro = signal<AuditoriaResponseDTO | null>(null);
  selectedUsuario  = signal<Usuario | null>(null);
  isLoadingUser    = signal(false);

  // ── Lifecycle ──────────────────────────────────────────
  ngOnInit(): void {
    this.cargarRegistros();
  }

  // ── Data Loading ───────────────────────────────────────
  cargarRegistros(): void {
    this.isLoading.set(true);

    const obs = this.hayFiltrosActivos()
      ? this.auditoriaService.filtrar(this.buildFiltros(), this.currentPage, this.pageSize)
      : this.auditoriaService.listar(this.currentPage, this.pageSize);

    obs.subscribe({
      next: (res: PageResponse<AuditoriaResponseDTO>) => {
        const content = res.content ?? [];
        this.registros.set(content);
        this.totalElements = res.totalElements ?? 0;
        this.isLoading.set(false);
        this.cdr.detectChanges();

        // Cargar nombres de usuario si faltan
        this.completarNombresUsuarios(content);
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo cargar el historial de auditoría',
        });
        this.isLoading.set(false);
      },
    });
  }

  onPageChange(event: TableLazyLoadEvent): void {
    const first = event.first ?? 0;
    const rows  = event.rows  ?? this.pageSize;
    this.currentPage = Math.floor(first / rows);
    this.pageSize    = rows;
    this.cargarRegistros();
  }

  private completarNombresUsuarios(registros: AuditoriaResponseDTO[]): void {
    const idsSinNombre = [...new Set(
      registros
        .filter(r => !r.nombreUsuario || r.nombreUsuario === r.idUsuario)
        .map(r => r.idUsuario)
    )];

    idsSinNombre.forEach(id => {
      this.usuarioService.getUsuario(id).subscribe({
        next: (user) => {
          const nombreCompleto = `${user.nombres} ${user.apellidos}`;
          this.registros.update(regs => regs.map(r =>
            r.idUsuario === id ? { ...r, nombreUsuario: nombreCompleto } : r
          ));
        }
      });
    });
  }

  // ── Filters ────────────────────────────────────────────
  private hayFiltrosActivos(): boolean {
    return !!(
      this.selectedTipo   ||
      this.idUsuarioFiltro ||
      this.fechaDesde     ||
      this.fechaHasta
    );
  }

  private buildFiltros(): AuditoriaFilterDTO {
    return {
      tipoCambio: this.selectedTipo  ?? undefined,
      idUsuario:  this.idUsuarioFiltro || undefined,
      fechaDesde: this.fechaDesde?.toISOString() ?? undefined,
      fechaHasta: this.fechaHasta?.toISOString() ?? undefined,
      sort: 'fecha,desc',
    };
  }

  aplicarFiltros(): void {
    this.currentPage = 0;
    this.cargarRegistros();
  }

  limpiarFiltros(): void {
    this.selectedTipo    = null;
    this.idUsuarioFiltro = '';
    this.fechaDesde      = null;
    this.fechaHasta      = null;
    this.currentPage     = 0;
    this.cargarRegistros();
  }

  // ── Detail Dialog ──────────────────────────────────────
  verDetalle(registro: AuditoriaResponseDTO): void {
    this.selectedRegistro.set(registro);
    this.selectedUsuario.set(null);
    this.detailVisible = true;

    // Cargar info extra del usuario
    this.isLoadingUser.set(true);
    this.usuarioService.getUsuario(registro.idUsuario).subscribe({
      next: (user) => {
        this.selectedUsuario.set(user);
        this.isLoadingUser.set(false);
      },
      error: () => {
        this.isLoadingUser.set(false);
        // No mostramos error crítico, solo no aparecerá el detalle extra
      }
    });
  }

  // ── Revertir ───────────────────────────────────────────
  revertirCambio(registro: AuditoriaResponseDTO): void {
    this.auditoriaService.revertir(registro.id).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Reversión registrada',
          detail: `El cambio de ${registro.nombreUsuario} fue marcado para revertir`,
        });
        this.cargarRegistros();
      },
      error: () =>
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo revertir el cambio',
        }),
    });
  }

  // ── Exports ────────────────────────────────────────────
  exportarPdf(): void {
    this.isExporting.set(true);
    this.auditoriaService.exportarPdf(this.buildFiltros()).subscribe({
      next: (blob) => {
        this.descargar(blob, 'auditoria.pdf', 'application/pdf');
        this.isExporting.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo exportar el PDF' });
        this.isExporting.set(false);
      },
    });
  }

  exportarExcel(): void {
    this.isExporting.set(true);
    this.auditoriaService.exportarExcel(this.buildFiltros()).subscribe({
      next: (blob) => {
        this.descargar(blob, 'auditoria.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        this.isExporting.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo exportar el Excel' });
        this.isExporting.set(false);
      },
    });
  }

  private descargar(blob: Blob, filename: string, type: string): void {
    const url = URL.createObjectURL(new Blob([blob], { type }));
    const a   = document.createElement('a');
    a.href    = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Helpers UI ─────────────────────────────────────────
  getSeverityTipo(tipo: string): 'info' | 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (tipo) {
      case 'CREACION':      return 'success';
      case 'EDICION':       return 'info';
      case 'ELIMINACION':   return 'danger';
      case 'CAMBIO_ESTADO': return 'warn';
      case 'CAMBIO_ROL':    return 'contrast';
      default:              return 'secondary';
    }
  }

  getLabelTipo(tipo: string): string {
    return this.tiposCambio.find((t) => t.value === tipo)?.label ?? tipo;
  }

  getIconoTipo(tipo: string): string {
    switch (tipo) {
      case 'CREACION':      return 'pi pi-plus-circle';
      case 'EDICION':       return 'pi pi-pen-to-square';
      case 'ELIMINACION':   return 'pi pi-trash';
      case 'CAMBIO_ESTADO': return 'pi pi-refresh';
      case 'CAMBIO_ROL':    return 'pi pi-shield';
      default:              return 'pi pi-info-circle';
    }
  }

  getInitials(nombre: string): string {
    return (nombre ?? 'U')
      .split(' ')
      .slice(0, 2)
      .map((p) => p.charAt(0))
      .join('')
      .toUpperCase();
  }
}
