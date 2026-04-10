import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment.development';
import { Observable } from 'rxjs';
import { Grado } from '@models/grado.model';

@Injectable({
  providedIn: 'root'
})
export class GradoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/grados`;

  getGrados(): Observable<Grado[]> {
    return this.http.get<Grado[]>(this.baseUrl);
  }

  createGrado(grado: Grado): Observable<Grado> {
    return this.http.post<Grado>(this.baseUrl, grado);
  }

  updateGrado(id: string, grado: Grado): Observable<Grado> {
    return this.http.put<Grado>(`${this.baseUrl}/${id}`, grado);
  }

  deleteGrado(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
