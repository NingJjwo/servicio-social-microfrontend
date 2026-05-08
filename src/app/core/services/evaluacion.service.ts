import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import {
  EvaluacionEstudianteRequest,
  EvaluacionEntidadRequest,
  EvaluacionResumen,
  ReporteAnonimo
} from '@models/evaluacion.model';

/**
 * HUSSO-10: Servicio Angular para la retroalimentación cruzada entre actores.
 */
@Injectable({ providedIn: 'root' })
export class EvaluacionService {
  private readonly http    = inject(HttpClient);
  private readonly apiUrl  = `${environment.apiUrl}/evaluacion`;

  /** CI-2: Estudiante envía evaluación sobre la entidad */
  evaluarComoEstudiante(
    postulacionId: string,
    dto: EvaluacionEstudianteRequest
  ): Observable<{ data: EvaluacionResumen }> {
    return this.http.post<{ data: EvaluacionResumen }>(
      `${this.apiUrl}/estudiante?postulacionId=${postulacionId}`,
      dto
    );
  }

  /** CI-3: Entidad envía evaluación sobre el estudiante */
  evaluarComoEntidad(
    postulacionId: string,
    dto: EvaluacionEntidadRequest
  ): Observable<{ data: EvaluacionResumen }> {
    return this.http.post<{ data: EvaluacionResumen }>(
      `${this.apiUrl}/entidad?postulacionId=${postulacionId}`,
      dto
    );
  }

  /** Consulta las evaluaciones existentes de una postulación */
  getEvaluaciones(postulacionId: string): Observable<{ data: EvaluacionResumen[] }> {
    return this.http.get<{ data: EvaluacionResumen[] }>(`${this.apiUrl}/${postulacionId}`);
  }

  /** CI-5: Reporte anónimo de promedios (solo coordinador) */
  getReporteAnonimo(): Observable<{ data: ReporteAnonimo }> {
    return this.http.get<{ data: ReporteAnonimo }>(`${this.apiUrl}/reporte-anonimo`);
  }
}
