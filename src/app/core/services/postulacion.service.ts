import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { Postulacion, PostulacionRequest } from '@models/postulacion.model';


@Injectable({
    providedIn: 'root'
})
export class PostulacionService {
    private readonly base = `${environment.apiUrl}/postulaciones`;

    constructor(private http: HttpClient) { }

    getByEstudiante(id: string): Observable<Postulacion[]> {
        return this.http.get<Postulacion[]>(`${this.base}/estudiante/${id}`);
    }

    create(postulacion: PostulacionRequest): Observable<Postulacion> {
        return this.http.post<Postulacion>(this.base, postulacion);
    }

}