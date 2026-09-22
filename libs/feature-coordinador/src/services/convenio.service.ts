import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import {
  ConvenioResumen,
  ConvenioDetalle,
  ConvenioRequest
} from '../models/convenio.model';

@Injectable({ providedIn: 'root' })
export class ConvenioService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/convenios`;

  getResumen(): Observable<ConvenioResumen[]> {
    return this.http.get<ConvenioResumen[]>(`${this.base}/resumen`);
  }

  getDetalle(id: string, idEntEdu: string, idEntSs: string): Observable<ConvenioDetalle> {
    return this.http.get<ConvenioDetalle>(`${this.base}/${id}/${idEntEdu}/${idEntSs}/detalle`);
  }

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
}