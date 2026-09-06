import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { CertificadoEstado, TrazabilidadCertificado } from '../../models/certificados/certificado.model';

@Injectable({
  providedIn: 'root'
})
export class CertificadoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/certificado`;

  getEstado(): Observable<CertificadoEstado> {
    return this.http.get<CertificadoEstado>(`${this.apiUrl}/estado`);
  }

  descargarCertificado(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/descargar`, { responseType: 'blob' });
  }

  getTrazabilidad(): Observable<TrazabilidadCertificado[]> {
    return this.http.get<TrazabilidadCertificado[]>(`${this.apiUrl}/trazabilidad`);
  }

  validarCertificado(estudianteId: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${estudianteId}/validar`, {});
  }
}
