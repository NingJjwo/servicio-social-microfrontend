import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { OfertaEntidad } from '@models/oferta-entidad.model';


@Injectable({
    providedIn: 'root'
})
export class OfertaEntidadService {
    private readonly base = `${environment.apiUrl}/ofertas-entidad`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<OfertaEntidad[]> {
        return this.http.get<OfertaEntidad[]>(`${this.base}`);
    }

}