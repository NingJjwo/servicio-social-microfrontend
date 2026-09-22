import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Actividad, ActividadRequest } from '../../models/actividades/actividad.model';


@Injectable({
    providedIn: 'root'
})
export class ActividadService {
    private readonly base = `${environment.apiUrl}/actividades`;

    constructor(private http: HttpClient) { }

    getByIdOferta(idOferta: string): Observable<Actividad[]> {
        return this.http.get<Actividad[]>(`${this.base}/oferta/${idOferta}`);
    }

    create(data: ActividadRequest | any): Observable<Actividad> {
        return this.http.post<Actividad>(this.base, data);
    }

    update(id: string, data: ActividadRequest | any): Observable<Actividad> {
        return this.http.put<Actividad>(`${this.base}/${id}`, data);
    }

    delete(id: string): Observable<void> {
        return this.http.delete<void>(`${this.base}/${id}`);
    }
}
