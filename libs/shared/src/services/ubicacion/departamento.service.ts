import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Departamento } from '../../models/ubicacion/ubicacion.model';


@Injectable({
    providedIn: 'root'
})
export class DepartamentoService {
    private readonly base = `${environment.apiUrl}/departamentos`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<Departamento[]> {
        return this.http.get<Departamento[]>(`${this.base}`);
    }

}