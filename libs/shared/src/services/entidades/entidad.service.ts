import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Entidad, DashboardEntidad } from '../../models/entidades/entidad.model';
import { GenericListData } from '../../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class EntidadService {
  private readonly base = `${environment.apiUrl}/entidades`;

  constructor(private http: HttpClient) { }

  getById(id: string): Observable<Entidad> {
    return this.http.get<Entidad>(`${this.base}/${id}`);
  }

  getDashboardResumen(entidadId?: string): Observable<DashboardEntidad> {
    const url = entidadId
      ? `${environment.apiUrl}/dashboard/entidad/resumen?entidadId=${entidadId}`
      : `${environment.apiUrl}/dashboard/entidad/resumen`;
    return this.http.get<DashboardEntidad>(url);
  }

  getPendientes(): Observable<Entidad[]> {
    return this.http.get<Entidad[]>(`${this.base}/pendientes`);
  }

  aprobar(id: string): Observable<Entidad> {
    return this.http.post<Entidad>(`${this.base}/${id}/aprobar`, {});
  }

  rechazar(id: string, motivo: string): Observable<Entidad> {
    return this.http.post<Entidad>(`${this.base}/${id}/rechazar`, { motivo });
  }

  suspender(id: string, motivo: string): Observable<Entidad> {
    return this.http.post<Entidad>(`${this.base}/${id}/suspender`, { motivo });
  }

  reactivar(id: string): Observable<Entidad> {
    return this.http.post<Entidad>(`${this.base}/${id}/reactivar`, {});
  }

  getAll(): Observable<Entidad[]> {
    return this.http.get<Entidad[]>(this.base);
  }

  getByTipo(tipo: string): Observable<Entidad[]> {
    return this.http.get<Entidad[]>(`${this.base}/tipo/${tipo}`);
  }

  getByTipoNot(tipo: string): Observable<Entidad[]> {
    return this.http.get<Entidad[]>(`${this.base}/no-tipo/${tipo}`);
  }

  guardarImagen(id: string, file: File): Observable<Entidad> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Entidad>(`${this.base}/${id}/image`, formData);
  }
}
