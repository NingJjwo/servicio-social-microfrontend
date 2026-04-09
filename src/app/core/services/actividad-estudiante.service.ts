import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { ActividadEstudiante, ActividadEstudianteRequest, CalificacionActividadEstudiante } from '@models/actividad-estudiante.model';


@Injectable({
    providedIn: 'root'
})
export class ActividadEstudianteService {
    private readonly base = `${environment.apiUrl}/actividad-estudiantes`;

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

    create(ActividadEstudianteRequest: ActividadEstudianteRequest): Observable<ActividadEstudiante> {
        return this.http.post<ActividadEstudiante>(`${this.base}`, ActividadEstudianteRequest);
    }

    calificar(id: string, CalificacionActividadEstudiante: CalificacionActividadEstudiante): Observable<ActividadEstudiante> {
        return this.http.put<ActividadEstudiante>(`${this.base}/${id}/calificar`, CalificacionActividadEstudiante);
    }
}