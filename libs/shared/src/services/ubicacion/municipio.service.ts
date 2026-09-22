import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Municipio } from '../../models/ubicacion/ubicacion.model';


@Injectable({
    providedIn: 'root'
})
export class MunicipioService {
    private readonly base = `${environment.apiUrl}/municipios`;

    constructor(private http: HttpClient) { }

    getAllByDepartamento(id: string): Observable<Municipio[]> {
        return this.http.get<Municipio[]>(`${this.base}/departamento/${id}`);
    }

}