import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { AdelantoHoras, AdelantoRequest } from '../models/adelanto-horas.model';

@Injectable({
  providedIn: 'root'
})
export class AdelantoHorasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/adelanto-horas`;

  registrarAdelanto(payload: AdelantoRequest): Observable<AdelantoHoras> {
    return this.http.post<AdelantoHoras>(`${this.base}/registrar`, payload);
  }

  getAdelantosPorEstudiante(estudianteId: string): Observable<AdelantoHoras[]> {
    return this.http.get<AdelantoHoras[]>(`${this.base}/estudiante/${estudianteId}`);
  }

  eliminarAdelanto(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}