import { Injectable, signal, inject, PLATFORM_ID, DestroyRef, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { of, Subject, Observable, merge, timer } from 'rxjs';
import { catchError, map, tap, delayWhen, expand, take, switchMap, timeout } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '@env/environment';

export type ConnectionStatus = 'ONLINE' | 'OFFLINE' | 'RECONNECTING';

@Injectable({
  providedIn: 'root'
})
export class ConnectionService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);

  private readonly healthUrl = `${environment.apiUrl}/health`;

  private readonly statusSignal = signal<ConnectionStatus>('ONLINE');
  readonly status = this.statusSignal.asReadonly();

  private readonly reconnectedSubject = new Subject<void>();
  readonly reconnected$ = this.reconnectedSubject.asObservable();

  private readonly manualCheck$ = new Subject<void>();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.startMonitoring();
    }
  }

  notifyError(): void {
    if (this.statusSignal() === 'ONLINE') {
      console.warn('[ConnectionService] Notified of potential failure. Interrupting silent period...');
      this.statusSignal.set('RECONNECTING');
      this.manualCheck$.next();
    }
  }

  private startMonitoring(): void {
    this.ngZone.runOutsideAngular(() => {
      merge(of(null), this.manualCheck$)
        .pipe(
          switchMap(() => this.runCheckLoop()),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe();
    });
  }

  private runCheckLoop(): Observable<unknown> {
    return this.checkHealth().pipe(
      tap((isUp) => this.handleHealthCheckResult(isUp)),
      expand(() => this.checkHealth().pipe(
        tap((isUp) => this.handleHealthCheckResult(isUp)),
        delayWhen(() => timer(this.statusSignal() === 'ONLINE' ? 30000 : 5000))
      ))
    );
  }

  private handleHealthCheckResult(isUp: boolean): void {
    this.ngZone.run(() => {
      const previousStatus = this.statusSignal();
      const newStatus: ConnectionStatus = isUp ? 'ONLINE' : 'OFFLINE';

      if (newStatus !== previousStatus) {
        console.log(`[ConnectionService] Status: ${previousStatus} -> ${newStatus}`);
        if (previousStatus !== 'ONLINE' && newStatus === 'ONLINE') {
          this.reconnectedSubject.next();
        }
        this.statusSignal.set(newStatus);
      }
    });
  }

  private checkHealth(): Observable<boolean> {
    return this.http.get(this.healthUrl, { observe: 'response' }).pipe(
      map(res => res.status === 200),
      catchError(() => of(false)),
      take(1)
    );
  }
}
