import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable, of, tap } from 'rxjs';
import { Usuario } from '../../models/usuarios/usuario.model';


@Injectable({
    providedIn: 'root'
})
export class UsuarioService {
    private readonly base = `${environment.apiUrl}/usuarios`;
    private readonly cache = new Map<string, Usuario>();

    constructor(private http: HttpClient) { }

    tieneEnCache(id: string): boolean {
        return this.cache.has(id);
    }

    getUsuario(id: string): Observable<Usuario> {
        const cached = this.cache.get(id);
        if (cached) {
            return of(cached);
        }
        return this.http.get<Usuario>(`${this.base}/${id}`).pipe(
            tap(u => this.cache.set(id, u))
        );
    }

    getUsuarioByCorreo(correo: string): Observable<Usuario> {
        return this.http.get<Usuario>(`${this.base}/correo/${correo}`);
    }

    updateUsuario(id: string, data: Partial<Usuario>): Observable<Usuario> {
        this.cache.delete(id);
        return this.http.put<Usuario>(`${this.base}/${id}`, data);
    }

}