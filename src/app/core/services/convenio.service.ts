import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  ConvenioResumen,
  ConvenioDetalle,
  ConvenioRequest,
  ConvenioStats,
  EstadoConvenio
} from '@models/convenio.model';
import { GenericListData } from '@models/api-response.model';

@Injectable({ providedIn: 'root' })
export class ConvenioService {
  private readonly base = `${environment.apiUrl}/convenios`;

  constructor(private http: HttpClient) {}

  /** Todos los convenios con estado calculado */
  getResumen(): Observable<ConvenioResumen[]> {
    return this.http.get<ConvenioResumen[]>(`${this.base}/resumen`);
  }

  /** Calcular stats de resumen desde la lista */
  calcularStats(convenios: ConvenioResumen[]): ConvenioStats {
    return {
      totalActivos: convenios.filter(c => c.activo).length,
      totalVigentes: convenios.filter(c => c.estadoConvenio === EstadoConvenio.ACTIVO).length,
      totalPorRenovar: convenios.filter(c => c.estadoConvenio === EstadoConvenio.POR_RENOVAR).length,
      totalCuposDisponibles: convenios.reduce((acc, c) => acc + (c.cuposDisponibles ?? 0), 0)
    };
  }

  /** Detalle con info de contacto y responsable */
  getDetalle(id: string, idEntEdu: string, idEntSs: string): Observable<ConvenioDetalle> {
    return this.http.get<ConvenioDetalle>(`${this.base}/${id}/${idEntEdu}/${idEntSs}/detalle`);
  }

  /** Registrar nuevo convenio con PDF y fechas */
  registrar(dto: ConvenioRequest, archivo?: File): Observable<ConvenioResumen> {
    const formData = new FormData();
    formData.append('dto', JSON.stringify(dto));
    if (archivo) {
      formData.append('archivo', archivo);
    }
    return this.http.post<ConvenioResumen>(`${this.base}/registrar`, formData);
  }

  actualizar(id: string, idEntEdu: string, idEntSs: string, dto: ConvenioRequest): Observable<ConvenioResumen> {
    return this.http.put<ConvenioResumen>(`${this.base}/${id}/${idEntEdu}/${idEntSs}`, dto);
  }

  eliminar(id: string, idEntEdu: string, idEntSs: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/${idEntEdu}/${idEntSs}`);
  }

  getByEntidadEducativa(entidadId: string): Observable<ConvenioResumen[]> {
    return this.http.get<ConvenioResumen[]>(`${this.base}/entidad-educativa/${entidadId}/resumen`);
  }

  getByEntidadSs(entidadId: string): Observable<ConvenioResumen[]> {
    return this.http.get<ConvenioResumen[]>(`${this.base}/entidad-ss/${entidadId}/resumen`);
  }
}
