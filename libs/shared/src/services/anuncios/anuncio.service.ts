import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '@env/environment';
import { AnuncioRequest, AnuncioResponse } from '../../models/anuncios/anuncio.model';

interface ApiListResponse<T> { data: T[]; }
interface ApiDataResponse<T> { data: T; }

@Injectable({ providedIn: 'root' })
export class AnuncioService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${environment.apiUrl}/anuncios`;

    getAnuncios(): Observable<AnuncioResponse[]> {
        return this.http.get<ApiListResponse<AnuncioResponse>>(this.apiUrl).pipe(
            map(resp => resp.data ?? []),
            tap(list => console.log('[Anuncios] Anuncios activos:', list))
        );
    }

    getAnunciosAdmin(): Observable<AnuncioResponse[]> {
        return this.http.get<ApiListResponse<AnuncioResponse>>(`${this.apiUrl}/admin`).pipe(
            map(resp => resp.data ?? []),
            tap(list => console.log('[Anuncios] Anuncios Admin:', list))
        );
    }

    crearAnuncio(request: AnuncioRequest): Observable<AnuncioResponse> {
        return this.http.post<ApiDataResponse<AnuncioResponse>>(this.apiUrl, request).pipe(
            map(resp => resp.data)
        );
    }

    marcarComoLeido(id: string): Observable<void> {
        return this.http.post<void>(`${this.apiUrl}/${id}/leer`, {});
    }

    archivar(id: string): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${id}/archivar`, {});
    }

    desarchivar(id: string): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${id}/desarchivar`, {});
    }

    actualizarAnuncio(id: string, request: AnuncioRequest): Observable<AnuncioResponse> {
        return this.http.put<ApiDataResponse<AnuncioResponse>>(`${this.apiUrl}/${id}`, request).pipe(
            map(resp => resp.data)
        );
    }

    eliminarAnuncio(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }
}
