import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment.development';
import { AdelantoHoras } from '@models/adelanto-horas.model';

@Injectable({
  providedIn: 'root'
})
export class AdelantoHorasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/adelanto-horas`;

  registrarAdelanto(payload: { idEstudiante: string; cantidadHoras: number; actividadesRealizadas: string; justificacion: string }): Observable<any> {
    return this.http.post(`${this.base}/registrar`, payload);
  }

  getAdelantosPorEstudiante(estudianteId: string): Observable<AdelantoHoras[]> {
    return this.http.get<AdelantoHoras[]>(`${this.base}/estudiante/${estudianteId}`);
  }

  eliminarAdelanto(id: string): Observable<any> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
