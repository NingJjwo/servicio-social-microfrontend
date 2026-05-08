import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { AsistenciaEstudiante, RegistrarAsistenciaRequest } from '@models/asistencia.model';
import { GenericResponse } from '@models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class AsistenciaService {
  private readonly base = `${environment.apiUrl}/asistencia`;

  constructor(private http: HttpClient) {}

  getEstudiantesByActividad(idActividad: string): Observable<AsistenciaEstudiante[]> {
    return this.http.get<AsistenciaEstudiante[]>(`${this.base}/estudiantes/${idActividad}`);
  }

  registrarAsistencia(payload: RegistrarAsistenciaRequest): Observable<GenericResponse> {
    return this.http.post<GenericResponse>(`${this.base}/registrar`, payload);
  }

  validarActividad(idActividadEstudiante: string): Observable<GenericResponse> {
    return this.http.post<GenericResponse>(`${this.base}/validar/${idActividadEstudiante}`, {});
  }
}
