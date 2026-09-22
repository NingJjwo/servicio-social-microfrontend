import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Postulacion, PostulacionRequest } from '../../models/postulaciones/postulacion.model';


@Injectable({
    providedIn: 'root'
})
export class PostulacionService {
    private readonly base = `${environment.apiUrl}/postulaciones`;

    constructor(private http: HttpClient) { }

    getById(id: string): Observable<Postulacion> {
        return this.http.get<Postulacion>(`${this.base}/${id}`);
    }

    getByEstudiante(id: string): Observable<Postulacion[]> {
        return this.http.get<Postulacion[]>(`${this.base}/estudiante/${id}`);
    }

    getByOfertaId(id: string): Observable<Postulacion[]> {
        return this.http.get<Postulacion[]>(`${this.base}/oferta/${id}`);
    }

    postular(postulacion: PostulacionRequest): Observable<Postulacion> {
        return this.http.post<Postulacion>(`${this.base}`, postulacion);
    }

    aceptar(id: string): Observable<Postulacion> {
        return this.http.patch<Postulacion>(`${this.base}/${id}/aceptar`, null);
    }

    rechazar(id: string): Observable<Postulacion> {
        return this.http.patch<Postulacion>(`${this.base}/${id}/rechazar`, null);
    }
}