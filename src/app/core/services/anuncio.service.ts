import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '@env/environment';
import { AnuncioRequest, AnuncioResponse } from '@models/anuncio.model';

@Injectable({ providedIn: 'root' })
export class AnuncioService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${environment.apiUrl}/anuncios`;

    getAnuncios(): Observable<AnuncioResponse[]> {
        return this.http.get<AnuncioResponse[]>(this.apiUrl).pipe(
            tap(resp => console.log('[HUSSO-19] Anuncios Estudiante:', resp))
        );
    }

    getAnunciosAdmin(): Observable<AnuncioResponse[]> {
        return this.http.get<AnuncioResponse[]>(`${this.apiUrl}/admin`).pipe(
            tap(resp => console.log('[HUSSO-19] Anuncios Admin:', resp))
        );
    }

    crearAnuncio(request: AnuncioRequest): Observable<AnuncioResponse> {
        return this.http.post<AnuncioResponse>(this.apiUrl, request);
    }

    marcarComoLeido(id: string): Observable<any> {
        return this.http.post(`${this.apiUrl}/${id}/leer`, {});
    }

    archivar(id: string): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}/archivar`, {});
    }

    desarchivar(id: string): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}/desarchivar`, {});
    }

    actualizarAnuncio(id: string, request: AnuncioRequest): Observable<AnuncioResponse> {
        return this.http.put<AnuncioResponse>(`${this.apiUrl}/${id}`, request);
    }

    eliminarAnuncio(id: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }
}
