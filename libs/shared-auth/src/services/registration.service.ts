import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable, catchError, throwError } from 'rxjs';
import { RegisterRequest } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class RegistrationService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly auth = `${this.api}/auth`;

  register(request: RegisterRequest): Observable<unknown> {
    return this.http.post(`${this.auth}/register`, request).pipe(
      catchError(err => {
        console.error('Registration error details:', err);
        return throwError(() => err);
      })
    );
  }
}
