import { InjectionToken, Signal } from '@angular/core';
import { FiltroNotificacion, NotificacionItem, NotificacionLivePayload } from '../models/notificaciones/notificacion.model';

/**
 * Contrato del centro de notificaciones (libs/shared).
 *
 * El componente lo consume sin conocer la implementación; la raíz
 * de composición (src/app) provee el store real que orquesta los
 * dominios. Dirección válida: shared define, app implementa.
 */
export interface NotificationCenterApi {
  readonly notificaciones: Signal<NotificacionItem[]>;
  readonly filtroActivo: Signal<FiltroNotificacion>;
  readonly cargando: Signal<boolean>;
  readonly noLeidasCount: Signal<number>;
  readonly notificacionesFiltradas: Signal<NotificacionItem[]>;
  cargarNotificaciones(rol: string): void;
  marcarComoLeida(id: string): void;
  marcarTodasComoLeidas(): void;
  eliminarNotificacion(id: string): void;
  setFiltro(filtro: FiltroNotificacion): void;
  recibirNotificacionLive(payload: NotificacionLivePayload): void;
}

export const NOTIFICATION_CENTER = new InjectionToken<NotificationCenterApi>(
  'NOTIFICATION_CENTER'
);
