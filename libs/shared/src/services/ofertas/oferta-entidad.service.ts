import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { OfertaEntidad, OfertaEntidadRequest } from '../../models/ofertas/oferta-entidad.model';


@Injectable({
    providedIn: 'root'
})
export class OfertaEntidadService {
    private readonly base = `${environment.apiUrl}/ofertas-entidad`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<OfertaEntidad[]> {
        return this.http.get<OfertaEntidad[]>(`${this.base}`);
    }

    getByEntidadSs(entidadId: string): Observable<OfertaEntidad[]> {
        return this.http.get<OfertaEntidad[]>(`${this.base}/entidad-ss/${entidadId}`);
    }

    getById(id: string): Observable<OfertaEntidad> {
        return this.http.get<OfertaEntidad>(`${this.base}/${id}`);
    }

    create(data: OfertaEntidadRequest): Observable<OfertaEntidad> {
        return this.http.post<OfertaEntidad>(this.base, data);
    }

    update(id: string, data: OfertaEntidadRequest): Observable<OfertaEntidad> {
        return this.http.put<OfertaEntidad>(`${this.base}/${id}`, data);
    }

    delete(id: string): Observable<void> {
        return this.http.delete<void>(`${this.base}/${id}`);
    }

}