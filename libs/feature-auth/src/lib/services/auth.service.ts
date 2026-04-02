import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { environment } from '../../../../../src/environments/environment';
import { KeycloakTokenResponse, JwtPayload } from '../models/auth.model';
import { tap, catchError } from 'rxjs/operators';
import { throwError, Observable } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  
  currentUser = signal<JwtPayload | null>(null);

  constructor(private http: HttpClient, private router: Router) {
    this.loadToken();
  }

  login(username: string, password: string): Observable<KeycloakTokenResponse> {
    const url = `${environment.keycloak.issuerUrl}/protocol/openid-connect/token`;
    
    const body = new HttpParams()
      .set('client_id', environment.keycloak.clientId)
      .set('username', username)
      .set('password', password)
      .set('grant_type', 'password');

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    return this.http.post<KeycloakTokenResponse>(url, body.toString(), { headers }).pipe(
      tap(res => {
        this.storeToken(res.access_token);
      }),
      catchError(err => {
        return throwError(() => err);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    const payload = this.currentUser();
    if (payload && payload.exp) {
      const now = Math.floor(Date.now() / 1000);
      return payload.exp > now;
    }
    return true;
  }

  getUserRoles(): string[] {
    const payload = this.currentUser();
    return payload?.realm_access?.roles || [];
  }

  private storeToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    const payload = this.decodeToken(token);
    this.currentUser.set(payload);
  }

  private loadToken(): void {
    const token = this.getToken();
    if (token) {
      const payload = this.decodeToken(token);
      this.currentUser.set(payload);
    }
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const decodedInfo = decodeURIComponent(atob(parts[1]).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(decodedInfo);
    } catch (e) {
      console.error('Error decoding JWT', e);
      return null;
    }
  }
}
