import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { SalaChat, MensajeChat } from '../../models/chat/chat.model';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/chat`;

  getSalas(): Observable<SalaChat[]> {
    return this.http.get<SalaChat[]>(`${this.apiUrl}/salas`);
  }

  crearSala(estudianteId: string, entidadId: string): Observable<SalaChat> {
    const params = new HttpParams()
      .set('estudianteId', estudianteId)
      .set('entidadId', entidadId);
    return this.http.post<SalaChat>(`${this.apiUrl}/salas`, null, { params });
  }

  getMensajes(salaId: string): Observable<MensajeChat[]> {
    return this.http.get<MensajeChat[]>(`${this.apiUrl}/salas/${salaId}/mensajes`);
  }

  enviarMensajeTexto(salaId: string, contenido: string): Observable<MensajeChat> {
    const formData = new FormData();
    formData.append('contenido', contenido);
    return this.http.post<MensajeChat>(`${this.apiUrl}/salas/${salaId}/mensajes`, formData);
  }
  
  enviarMensajeArchivo(salaId: string, file: File, contenido = ''): Observable<MensajeChat> {
    const formData = new FormData();
    if(contenido) formData.append('contenido', contenido);
    formData.append('archivo', file);
    return this.http.post<MensajeChat>(`${this.apiUrl}/salas/${salaId}/mensajes`, formData);
  }

  getArchivo(fileName: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/archivo/${fileName}`, { responseType: 'blob' });
  }
}
