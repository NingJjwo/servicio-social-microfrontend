import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { environment } from '@env/environment';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { KeycloakTokenResponse, JwtPayload } from '../models/auth.model';
import { tap, catchError, map, finalize } from 'rxjs/operators';
import { throwError, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';

  private readonly keycloak = environment.keycloak.issuerUrl;

  private readonly _currentUser = signal<JwtPayload | null>(null);
  readonly currentUser = this._currentUser.asReadonly();

  private clockOffset = 0;
  private refreshInProgress: Observable<string> | null = null;

  constructor() {
    this.loadToken();
  }

  login(username: string, password: string): Observable<KeycloakTokenResponse> {
    const url = `${this.keycloak}/protocol/openid-connect/token`;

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
        this.storeTokens(res.access_token, res.refresh_token);
      }),
      catchError(err => {
        return throwError(() => err);
      })
    );
  }

  refreshAccessToken(): Observable<string> {
    if (this.refreshInProgress) {
      return this.refreshInProgress;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token disponible'));
    }

    const url = `${this.keycloak}/protocol/openid-connect/token`;

    const body = new HttpParams()
      .set('client_id', environment.keycloak.clientId)
      .set('grant_type', 'refresh_token')
      .set('refresh_token', refreshToken);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    });

    this.refreshInProgress = this.http.post<KeycloakTokenResponse>(url, body.toString(), { headers }).pipe(
      tap(res => {
        this.storeTokens(res.access_token, res.refresh_token);
      }),
      map(res => res.access_token),
      catchError(err => {
        if (err.status === 400 || err.status === 401) {
          this.clearTokens();
        }
        return throwError(() => err);
      }),
      finalize(() => {
        this.refreshInProgress = null;
      })
    );

    return this.refreshInProgress;
  }

  forgotPassword(correo: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/forgot-password`, { correo }).pipe(
      catchError(err => {
        return throwError(() => err);
      })
    );
  }

  resetPassword(token: string, nuevaClave: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/reset-password`, { token, nuevaClave }).pipe(
      catchError(err => {
        return throwError(() => err);
      })
    );
  }

  logout(): void {
    this.clearTokens();
    localStorage.removeItem('ss_last_activity');
    localStorage.removeItem('ss_force_logout');

    const logoutUrl = `${this.keycloak}/protocol/openid-connect/logout`;
    const clientId = environment.keycloak.clientId;
    const redirectUri = window.location.origin + '/';

    window.location.href = `${logoutUrl}?client_id=${clientId}&post_logout_redirect_uri=${encodeURIComponent(redirectUri)}`;
  }

  getServerTimeSecs(): number {
    return Math.floor(Date.now() / 1000) + this.clockOffset;
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  clearTokens(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    this._currentUser.set(null);
  }

  getAuthenticatedImage(url: string): Observable<string> {
    return this.http.get(url, { responseType: 'blob' }).pipe(
      map(blob => URL.createObjectURL(blob))
    );
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;

    const payload = this.currentUser();
    if (payload && payload.exp) {
      const serverNowSecs = Math.floor(Date.now() / 1000) + this.clockOffset;
      if (payload.exp <= serverNowSecs) {
        return !!this.getRefreshToken();
      }
    }
    return true;
  }

  getUserRoles(): string[] {
    const payload = this.currentUser();
    return payload?.realm_access?.roles || [];
  }

  private storeTokens(token: string, refreshToken: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    const payload = this.decodeToken(token);

    if (payload && payload.iat) {
      this.clockOffset = payload.iat - Math.floor(Date.now() / 1000);
    }

    this._currentUser.set(payload);
  }

  private loadToken(): void {
    const token = this.getToken();
    if (token) {
      const payload = this.decodeToken(token);
      if (payload && payload.iat) {
        this.clockOffset = payload.iat - Math.floor(Date.now() / 1000);
      }
      if (payload && payload.exp && payload.exp <= this.getServerTimeSecs() && !this.getRefreshToken()) {
        this.clearTokens();
        return;
      }
      this._currentUser.set(payload);
    }
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      return jwtDecode<JwtPayload>(token);
    } catch (e) {
      console.error('Error decoding JWT', e);
      return null;
    }
  }
}
