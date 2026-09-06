import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { AuditoriaResponseDTO, AuditoriaFilterDTO, PageResponse, AuditoriaFilterState, FormatoExport } from '../models/auditoria.model';
import { toHttpParams } from '@shared/utils';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/auditoria`;

  private readonly exportEndpoints: Record<FormatoExport, string> = { pdf: '/exportar/pdf', excel: '/exportar/excel', };

  listar(page = 0, size = 20, sort = 'fecha,desc'): Observable<PageResponse<AuditoriaResponseDTO>> {
    return this.http.get<PageResponse<AuditoriaResponseDTO>>(this.base, { params: toHttpParams({ page, size, sort }) });
  }

  filtrar(filtros: AuditoriaFilterDTO, page = 0, size = 20, sort = 'fecha,desc'): Observable<PageResponse<AuditoriaResponseDTO>> {
    return this.http.get<PageResponse<AuditoriaResponseDTO>>(`${this.base}/filtrar`, { params: this.buildFilterParams(filtros, page, size, sort) });
  }

  private buildFilterParams(filtros: AuditoriaFilterDTO, page: number, size: number, sort: string) {
    return toHttpParams({
      page,
      size,
      sort: filtros.sort ?? sort,
      tipoCambio: filtros.tipoCambio,
      idUsuario: filtros.idUsuario,
      fechaDesde: filtros.fechaDesde,
      fechaHasta: filtros.fechaHasta,
    });
  }

  obtener(id: string): Observable<AuditoriaResponseDTO> {
    return this.http.get<AuditoriaResponseDTO>(`${this.base}/${id}`);
  }

  porUsuario(idUsuario: string): Observable<AuditoriaResponseDTO[]> {
    return this.http.get<AuditoriaResponseDTO[]>(`${this.base}/usuario/${idUsuario}`);
  }

  revertir(id: string): Observable<AuditoriaResponseDTO> {
    return this.http.post<AuditoriaResponseDTO>(`${this.base}/${id}/revertir`, {});
  }

  cargar(filtros: AuditoriaFilterState, page = 0, size = 20, sort = 'fecha,desc'): Observable<PageResponse<AuditoriaResponseDTO>> {
    return this.hayFiltros(filtros) ? this.filtrar(this.toFilterDTO(filtros, sort), page, size, sort) : this.listar(page, size, sort);
  }

  exportar(formato: FormatoExport, filtros: AuditoriaFilterState): Observable<Blob> {
    return this.http.get(`${this.base}${this.exportEndpoints[formato]}`, { params: toHttpParams(this.toFilterDTO(filtros)), responseType: 'blob' });
  }

  private hayFiltros(f: AuditoriaFilterState): boolean {
    return !!(f.tipoCambio || f.idUsuario || f.fechaDesde || f.fechaHasta);
  }

  private toFilterDTO(f: AuditoriaFilterState, sort = 'fecha,desc'): AuditoriaFilterDTO {
    return {
      tipoCambio: f.tipoCambio ?? undefined,
      idUsuario: f.idUsuario ?? undefined,
      fechaDesde: f.fechaDesde?.toISOString(),
      fechaHasta: f.fechaHasta?.toISOString(),
      sort,
    };
  }
}