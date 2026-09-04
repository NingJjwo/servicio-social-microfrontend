import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment.development';
import { 
  DashboardResumen, 
  SeguimientoEstudiante, 
  DashboardEstadisticas, 
  DetalleEstudiante 
} from '@models/coordinador.model';
import { EstudianteImportResultado } from '@models/estudiante-import.model';

@Injectable({
  providedIn: 'root'
})
export class CoordinadorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard/coordinador`;

  getResumen(): Observable<DashboardResumen> {
    return this.http.get<DashboardResumen>(`${this.baseUrl}/resumen`);
  }

  getSeguimiento(grado?: string, busqueda?: string): Observable<SeguimientoEstudiante[]> {
    let params = new HttpParams();
    if (grado) params = params.set('grado', grado);
    if (busqueda) params = params.set('busqueda', busqueda);
    
    return this.http.get<SeguimientoEstudiante[]>(`${this.baseUrl}/seguimiento`, { params });
  }

  getEstadisticas(): Observable<DashboardEstadisticas> {
    return this.http.get<DashboardEstadisticas>(`${this.baseUrl}/estadisticas`);
  }

  getDetalleEstudiante(id: string): Observable<DetalleEstudiante> {
    return this.http.get<DetalleEstudiante>(`${this.baseUrl}/estudiante/${id}/detalle`);
  }

  getReporteExcel(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/reporte/excel`, { responseType: 'blob' });
  }

  getReportePdf(): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/reporte/pdf`, { responseType: 'blob' });
  }

  importarEstudiantes(archivo: File): Observable<EstudianteImportResultado> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<EstudianteImportResultado>(
      `${environment.apiUrl}/coordinador/estudiantes/importar`,
      formData
    );
  }

  descargarPlantilla(): Observable<Blob> {
    return this.http.get(
      `${environment.apiUrl}/coordinador/estudiantes/plantilla`,
      { responseType: 'blob' }
    );
  }
}
