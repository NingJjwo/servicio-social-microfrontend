import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { Entidad } from '@models/entidad.model';
import { GenericListData } from '@models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class EntidadService {
  private readonly base = `${environment.apiUrl}/entidades`;

  constructor(private http: HttpClient) { }

  getPendientes(): Observable<GenericListData<Entidad>> {
    return this.http.get<GenericListData<Entidad>>(`${this.base}/pendientes`);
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

  getAll(): Observable<GenericListData<Entidad>> {
    return this.http.get<GenericListData<Entidad>>(this.base);
  }
}
