import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { ActividadEstudiante, ActividadEstudianteRequest, CalificacionActividadEstudiante } from '../../models/actividades/actividad-estudiante.model';


@Injectable({
    providedIn: 'root'
})
export class ActividadEstudianteService {
    private readonly base = `${environment.apiUrl}/actividades-estudiantes`;

    constructor(private http: HttpClient) { }

    getByIdEstudiante(idEstudiante: string): Observable<ActividadEstudiante[]> {
        return this.http.get<ActividadEstudiante[]>(`${this.base}/estudiante/${idEstudiante}`);
    }

    getByIdActividad(idActividad: string): Observable<ActividadEstudiante[]> {
        return this.http.get<ActividadEstudiante[]>(`${this.base}/actividad/${idActividad}`);
    }

    getById(id: string): Observable<ActividadEstudiante> {
        return this.http.get<ActividadEstudiante>(`${this.base}/${id}`);
    }

    create(formData: FormData): Observable<ActividadEstudiante> {
        return this.http.post<ActividadEstudiante>(`${this.base}`, formData);
    }

    calificar(id: string, CalificacionActividadEstudiante: CalificacionActividadEstudiante): Observable<ActividadEstudiante> {
        return this.http.put<ActividadEstudiante>(`${this.base}/${id}/calificar`, CalificacionActividadEstudiante);
    }

    getArchivo(fileName: string): Observable<Blob> {
        return this.http.get(`${this.base}/archivo/${fileName}`, { responseType: 'blob' });
    }
}