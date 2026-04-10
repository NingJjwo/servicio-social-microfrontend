import { Injectable, inject, NgZone, PLATFORM_ID, DestroyRef, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, merge, timer, Subject, Subscription, interval } from 'rxjs';
import { throttleTime, switchMap, tap, filter, startWith } from 'rxjs/operators';
import { AuthService } from './auth.service';

const IDLE_TIMEOUT_MS = 45 * 60 * 1000;      // 45 minutes 
const WARNING_BEFORE_MS = 40 * 60 * 1000;        // 40 minutes 
const THROTTLE_MS = 1000;
const COUNTDOWN_INTERVAL_MS = 10_000;

const STORAGE_KEY = 'ss_last_activity';
const STORAGE_LOGOUT_KEY = 'ss_force_logout';

@Injectable({
  providedIn: 'root'
})
export class IdleService {
  private readonly authService = inject(AuthService);
  private readonly ngZone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private activitySubscription: Subscription | null = null;
  private tickSubscription: Subscription | null = null;
  private storageListener: ((e: StorageEvent) => void) | null = null;
  private visibilityListener: (() => void) | null = null;

  private readonly _warningTriggered = new Subject<number>();
  readonly warningTriggered$ = this._warningTriggered.asObservable();

  private readonly _timeoutTriggered = new Subject<void>();
  readonly timeoutTriggered$ = this._timeoutTriggered.asObservable();

  readonly minutesRemaining = signal<number | null>(null);
  readonly isMonitoring = signal(false);
  readonly isTimedOut = signal(false);

  start(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.activitySubscription) return;

    this.recordActivity();
    this.isMonitoring.set(true);

    this.ngZone.runOutsideAngular(() => {
      this.listenToUserActivity();
      this.listenToStorageEvents();
      this.listenToVisibilityChanges();
      this.startTickLoop();
    });
  }

  stop(): void {
    this.minutesRemaining.set(null);
    this.isMonitoring.set(false);

    this.activitySubscription?.unsubscribe();
    this.activitySubscription = null;

    this.tickSubscription?.unsubscribe();
    this.tickSubscription = null;

    if (this.storageListener) {
      window.removeEventListener('storage', this.storageListener);
      this.storageListener = null;
    }

    if (this.visibilityListener) {
      document.removeEventListener('visibilitychange', this.visibilityListener);
      this.visibilityListener = null;
    }
  }

  private listenToUserActivity(): void {
    const activityEvents$ = merge(
      fromEvent(document, 'mousemove'),
      fromEvent(document, 'mousedown'),
      fromEvent(document, 'keydown'),
      fromEvent(document, 'scroll', { passive: true }),
      fromEvent(document, 'touchstart', { passive: true })
    );

    this.activitySubscription = activityEvents$.pipe(
      throttleTime(THROTTLE_MS),
      tap(() => this.recordActivity()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

  private listenToStorageEvents(): void {
    this.storageListener = (e: StorageEvent) => {
      if (e.key === STORAGE_LOGOUT_KEY && e.newValue) {
        this.ngZone.run(() => this.performAutoLogout(false));
      }
    };
    window.addEventListener('storage', this.storageListener);
  }

  private listenToVisibilityChanges(): void {
    this.visibilityListener = () => {
      if (document.visibilityState === 'visible') {
        this.evaluateIdleState();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityListener);
  }

  private startTickLoop(): void {
    this.tickSubscription = interval(COUNTDOWN_INTERVAL_MS).pipe(
      startWith(0),
      tap(() => this.evaluateIdleState()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

  private evaluateIdleState(): void {
    if (!this.isMonitoring()) return;

    const lastActivity = this.getLastActivityTime();
    if (!lastActivity) return;

    const elapsed = Date.now() - lastActivity;
    const remaining = IDLE_TIMEOUT_MS - elapsed;

    if (remaining <= 0) {
      this.ngZone.run(() => this.performAutoLogout(true));
      return;
    }

    if (remaining <= WARNING_BEFORE_MS) {
      const minutesLeft = Math.max(1, Math.ceil(remaining / 60000));
      const previousMinutes = this.minutesRemaining();

      this.ngZone.run(() => {
        this.minutesRemaining.set(minutesLeft);
        if (previousMinutes === null) {
          this._warningTriggered.next(minutesLeft);
        }
      });
    } else {
      if (this.minutesRemaining() !== null) {
        this.ngZone.run(() => this.minutesRemaining.set(null));
      }
    }
  }

  private recordActivity(): void {
    try {
      localStorage.setItem(STORAGE_KEY, Date.now().toString());
    } catch { }
  }

  private getLastActivityTime(): number | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? parseInt(raw, 10) : null;
    } catch {
      return null;
    }
  }

  private performAutoLogout(broadcast: boolean): void {
    console.warn('[IdleService] Session expired — 45 minutes of inactivity.');

    this.ngZone.run(() => {
      this.isTimedOut.set(true);
      this._timeoutTriggered.next();
    });

    this.stop();

    if (broadcast) {
      try {
        localStorage.setItem(STORAGE_LOGOUT_KEY, Date.now().toString());
        setTimeout(() => localStorage.removeItem(STORAGE_LOGOUT_KEY), 1000);
      } catch { }
    }

  }
}
