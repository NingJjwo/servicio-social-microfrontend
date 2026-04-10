import { Injectable, inject, NgZone, PLATFORM_ID, DestroyRef, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, interval } from 'rxjs';
import { tap, startWith } from 'rxjs/operators';
import { AuthService } from './auth.service';

const IDLE_TIMEOUT_MS = 45 * 60 * 1000;      // 45 minutes 
const WARNING_BEFORE_MS = 40 * 60 * 1000;        // 40 minutes 
const THROTTLE_MS = 1000;
const COUNTDOWN_INTERVAL_MS = 10_000;
const CHECK_INTERVAL_MS = 10_000;

const TOKEN_WARNING_WINDOW_MS = 2 * 60 * 1000;

const STORAGE_LOGOUT_KEY = 'ss_force_logout';

@Injectable({
  providedIn: 'root'
})
export class IdleService {
  private readonly authService = inject(AuthService);
  private readonly ngZone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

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
    if (this.tickSubscription) return;

    this.isMonitoring.set(true);

    this.ngZone.runOutsideAngular(() => {
      this.listenToStorageEvents();
      this.listenToVisibilityChanges();
      this.startTickLoop();
    });
  }

  stop(): void {
    this.minutesRemaining.set(null);
    this.isMonitoring.set(false);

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
        this.evaluateTokenExpiry();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityListener);
  }

  private startTickLoop(): void {
    this.tickSubscription = interval(CHECK_INTERVAL_MS).pipe(
      startWith(0),
      tap(() => this.evaluateTokenExpiry()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

  private evaluateTokenExpiry(): void {
    if (!this.isMonitoring()) return;

    const payload = this.authService.currentUser();
    if (!payload || !payload.exp) return;

    const serverNowMs = this.authService.getServerTimeSecs() * 1000;
    const expTimeMs = payload.exp * 1000;
    const remainingMs = expTimeMs - serverNowMs;

    if (remainingMs <= 0) {
      this.ngZone.run(() => this.performAutoLogout(true));
      return;
    }

    if (remainingMs <= TOKEN_WARNING_WINDOW_MS) {
      const minutesLeft = Math.max(1, Math.ceil(remainingMs / 60_000));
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

  private performAutoLogout(broadcast: boolean): void {
    this.stop();
    this.isTimedOut.set(true);
    this._timeoutTriggered.next();
    if (broadcast) {
      try {
        localStorage.setItem(STORAGE_LOGOUT_KEY, Date.now().toString());
        setTimeout(() => localStorage.removeItem(STORAGE_LOGOUT_KEY), 1000);
      } catch { }
    }
  }
}
