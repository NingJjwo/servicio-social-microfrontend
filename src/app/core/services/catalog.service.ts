import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { TipoIdentificacion, Entidad } from 'feature-auth';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  getTiposIdentificacion(): Observable<TipoIdentificacion[]> {
    return this.http.get<TipoIdentificacion[]>(`${this.api}/tipos-identificacion`);
  }

  getEntidades(): Observable<Entidad[]> {
    return this.http.get<Entidad[]>(`${this.api}/entidades`);
  }
}
