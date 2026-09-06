import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Usuario } from '../../models/usuarios/usuario.model';


@Injectable({
    providedIn: 'root'
})
export class UsuarioService {
    private readonly base = `${environment.apiUrl}/usuarios`;

    constructor(private http: HttpClient) { }

    getUsuario(id: string): Observable<Usuario> {
        return this.http.get<Usuario>(`${this.base}/${id}`);
    }

    getUsuarioByCorreo(correo: string): Observable<Usuario> {
        return this.http.get<Usuario>(`${this.base}/correo/${correo}`);
    }

    updateUsuario(id: string, data: Partial<Usuario>): Observable<Usuario> {
        return this.http.put<Usuario>(`${this.base}/${id}`, data);
    }

}