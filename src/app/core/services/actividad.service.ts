import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { Actividad } from '@models/actividad.model';


@Injectable({
    providedIn: 'root'
})
export class ActividadService {
    private readonly base = `${environment.apiUrl}/actividades`;

    constructor(private http: HttpClient) { }

    getByIdOferta(idOferta: string): Observable<Actividad[]> {
        return this.http.get<Actividad[]>(`${this.base}/oferta/${idOferta}`);
    }
}