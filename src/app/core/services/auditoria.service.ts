import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment.development';
import {
  AuditoriaResponseDTO,
  AuditoriaFilterDTO,
  PageResponse,
} from '@models/auditoria.model';

@Injectable({
  providedIn: 'root',
})
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/auditoria`;

  /**
   * GET /api/auditoria
   * RF-1: Listado paginado de todos los registros.
   */
  listar(page = 0, size = 20, sort = 'fecha,desc'): Observable<PageResponse<AuditoriaResponseDTO>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', sort);
    return this.http.get<PageResponse<AuditoriaResponseDTO>>(this.base, { params });
  }

  /**
   * GET /api/auditoria/filtrar
   * RF-2: Filtrado por tipo de cambio, usuario y rango de fechas.
   */
  filtrar(
    filtros: AuditoriaFilterDTO,
    page = 0,
    size = 20,
    sort = 'fecha,desc'
  ): Observable<PageResponse<AuditoriaResponseDTO>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', filtros.sort ?? sort);

    if (filtros.tipoCambio)  params = params.set('tipoCambio',  filtros.tipoCambio);
    if (filtros.idUsuario)   params = params.set('idUsuario',   filtros.idUsuario);
    if (filtros.fechaDesde)  params = params.set('fechaDesde',  filtros.fechaDesde);
    if (filtros.fechaHasta)  params = params.set('fechaHasta',  filtros.fechaHasta);

    return this.http.get<PageResponse<AuditoriaResponseDTO>>(`${this.base}/filtrar`, { params });
  }

  /**
   * GET /api/auditoria/{id}
   * Detalle de un registro específico.
   */
  obtener(id: string): Observable<AuditoriaResponseDTO> {
    return this.http.get<AuditoriaResponseDTO>(`${this.base}/${id}`);
  }

  /**
   * GET /api/auditoria/usuario/{idUsuario}
   * RF-1: Historial completo de acciones de un usuario.
   */
  porUsuario(idUsuario: string): Observable<AuditoriaResponseDTO[]> {
    return this.http.get<AuditoriaResponseDTO[]>(`${this.base}/usuario/${idUsuario}`);
  }

  /**
   * POST /api/auditoria/{id}/revertir
   * RF-3: Solicitud de reversión de un cambio crítico.
   */
  revertir(id: string): Observable<AuditoriaResponseDTO> {
    return this.http.post<AuditoriaResponseDTO>(`${this.base}/${id}/revertir`, {});
  }

  /**
   * GET /api/auditoria/exportar/pdf
   * RF-4: Exporta el historial en PDF inmutable con hash SHA-256.
   */
  exportarPdf(filtros: AuditoriaFilterDTO = {}): Observable<Blob> {
    let params = new HttpParams();
    if (filtros.tipoCambio)  params = params.set('tipoCambio',  filtros.tipoCambio);
    if (filtros.idUsuario)   params = params.set('idUsuario',   filtros.idUsuario);
    if (filtros.fechaDesde)  params = params.set('fechaDesde',  filtros.fechaDesde);
    if (filtros.fechaHasta)  params = params.set('fechaHasta',  filtros.fechaHasta);

    return this.http.get(`${this.base}/exportar/pdf`, {
      params,
      responseType: 'blob',
    });
  }

  /**
   * GET /api/auditoria/exportar/excel
   * RF-4 complementario: Exporta el historial en Excel.
   */
  exportarExcel(filtros: AuditoriaFilterDTO = {}): Observable<Blob> {
    let params = new HttpParams();
    if (filtros.tipoCambio)  params = params.set('tipoCambio',  filtros.tipoCambio);
    if (filtros.idUsuario)   params = params.set('idUsuario',   filtros.idUsuario);
    if (filtros.fechaDesde)  params = params.set('fechaDesde',  filtros.fechaDesde);
    if (filtros.fechaHasta)  params = params.set('fechaHasta',  filtros.fechaHasta);

    return this.http.get(`${this.base}/exportar/excel`, {
      params,
      responseType: 'blob',
    });
  }
}
