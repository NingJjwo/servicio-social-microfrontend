import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

export interface PoliticaPrivacidad {
  id: string;
  version: string;
  contenido: string;
  fechaCreacion: string;
  activo: boolean;
}

export interface ConsentimientoRequest {
  idPolitica: string;
  esMenor: boolean;
  acudienteNombre?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PrivacyService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/privacidad`;

  getPoliticaActual(): Observable<PoliticaPrivacidad> {
    return this.http.get<PoliticaPrivacidad>(`${this.apiUrl}/politica/actual`);
  }

  necesitaReaceptacion(): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/necesita-aceptacion`);
  }

  registrarConsentimiento(request: ConsentimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/consentimiento`, request);
  }

  descargarMisDatos(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/mis-datos`);
  }

  solicitarAccion(accion: 'RECTIFICACION' | 'ELIMINACION', detalle: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/solicitar-accion`, { accion, detalle });
  }
}
