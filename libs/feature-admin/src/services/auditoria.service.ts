import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { AuditoriaResponseDTO, AuditoriaFilterDTO, PageResponse, FormatoExport } from '../models/auditoria.model';
import { toHttpParams } from '@shared/utils';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/auditoria`;

  private readonly exportEndpoints: Record<FormatoExport, string> = { pdf: '/exportar/pdf', excel: '/exportar/excel' };

  listar(page = 0, size = 20, sort = 'fecha,desc'): Observable<PageResponse<AuditoriaResponseDTO>> {
    return this.http.get<PageResponse<AuditoriaResponseDTO>>(this.base, { params: toHttpParams({ page, size, sort }) });
  }

  filtrar(filtros: AuditoriaFilterDTO, page = 0, size = 20): Observable<PageResponse<AuditoriaResponseDTO>> {
    return this.http.get<PageResponse<AuditoriaResponseDTO>>(`${this.base}/filtrar`, {
      params: toHttpParams({ page, size, sort: filtros.sort, tipoCambio: filtros.tipoCambio, idUsuario: filtros.idUsuario, fechaDesde: filtros.fechaDesde, fechaHasta: filtros.fechaHasta }),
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

  exportar(formato: FormatoExport, filtros: AuditoriaFilterDTO): Observable<Blob> {
    return this.http.get(`${this.base}${this.exportEndpoints[formato]}`, { params: toHttpParams(filtros), responseType: 'blob' });
  }
}