import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { CertificadoEstado, TrazabilidadCertificado } from '../models/certificado.model';

@Injectable({
  providedIn: 'root'
})
export class CertificadoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/certificado`;

  /**
   * Obtiene el estado del certificado para el estudiante autenticado.
   */
  getEstado(): Observable<CertificadoEstado> {
    return this.http.get<CertificadoEstado>(`${this.apiUrl}/estado`);
  }

  /**
   * Descarga el certificado de cumplimiento en PDF.
   */
  descargarCertificado(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/descargar`, { responseType: 'blob' });
  }

  /**
   * Obtiene el historial de trazabilidad del certificado para el estudiante.
   */
  getTrazabilidad(): Observable<TrazabilidadCertificado[]> {
    return this.http.get<TrazabilidadCertificado[]>(`${this.apiUrl}/trazabilidad`);
  }

  /**
   * Valida el certificado de un estudiante (acción del coordinador).
   * @param estudianteId UUID del estudiante.
   */
  validarCertificado(estudianteId: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${estudianteId}/validar`, {});
  }
}
