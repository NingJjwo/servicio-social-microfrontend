import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable, map } from 'rxjs';
import { Usuario } from '@models/usuario.model';

export interface EstudianteRow extends Usuario {
  id?: number | string;
  curso: string;
  entidad: string;
  horas: string;
  progreso: number;
  estado: string;
  color: string;
}

@Injectable({
  providedIn: 'root'
})
export class EstudianteService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly endpoint = `${this.api}/usuarios/entidad-educativa`;

  getAllEstudiantes(entidadId: string): Observable<EstudianteRow[]> {
    return this.http.get<any[]>(`${this.endpoint}/${entidadId}`).pipe(
      map(estudiantes => estudiantes.map(est => this.mapToEstudianteRow(est)))
    );
  }

  private mapToEstudianteRow(est: any): EstudianteRow {
    return {
      ...est,
      nombres: `${est.nombres} ${est.apellidos}`,
      curso: est.grado ? `${est.grado}º Grado` : 'Por asignar',
      entidad: est.entidadSs || 'Sin asignar',
      horas: '0/80',
      progreso: 0,
      estado: est.activo ? 'Registrado' : 'Inactivo',
      color: est.activo ? 'sky' : 'slate'
    };
  }
}
