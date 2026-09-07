import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { GenericListData, GenericResponse } from '@shared/models/api-response.model';

export interface UsuarioRole {
  id: string;
  correo: string;
  nombres: string;
  apellidos: string;
  roles: string[];
  activo: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly base = `${environment.apiUrl}/roles`;

  constructor(private http: HttpClient) { }

  getAllUsersWithRoles(): Observable<UsuarioRole[]> {
    return this.http.get<UsuarioRole[]>(this.base);
  }

  updateRoles(id: string, roles: string[]): Observable<GenericResponse> {
    return this.http.put<GenericResponse>(`${this.base}/${id}`, { roles });
  }

  revokeAccess(id: string): Observable<GenericResponse> {
    return this.http.post<GenericResponse>(`${this.base}/${id}/revoke`, {});
  }
}
