import { Injectable, inject } from '@angular/core';
import { merge, Observable } from 'rxjs';
import { AuthService } from 'shared-auth';
import { WebsocketService } from '../infra/websocket.service';

/**
 * Infraestructura realtime de notificaciones (core).
 *
 * Única misión: conectar el WebSocket y exponer el stream de
 * notificaciones live por rol. No conoce el store (shared) ni
 * ningún servicio de dominio (features): 0 imports a features.
 *
 * Dirección válida: core -> core. El store (shared) consume este
 * canal; nunca al revés.
 */
@Injectable({
  providedIn: 'root',
})
export class NotificationLiveService {
  private readonly ws = inject(WebsocketService);
  private readonly authService = inject(AuthService);

  /**
   * Conecta el socket y devuelve el stream mergeado de los topics
   * que corresponden al rol. El suscriptor decide qué hacer con
   * cada payload (el store lo pushea a sus signals).
   */
  connectNotifications(ssId: string, rol: string): Observable<unknown> {
    this.ws.connect();

    const topics = ['/topic/notificaciones'];
    if (rol === 'Estudiante') {
      topics.push(`/topic/notificaciones/${ssId}`);
    } else if (rol === 'Coordinador' || rol === 'Admin') {
      topics.push('/topic/notificaciones/coordinacion');
    } else if (rol === 'Entidad') {
      topics.push('/topic/notificaciones/entidad');
      const token = this.authService.currentUser();
      const entidadId = (token as Record<string, unknown>)?.['id_ent_ss'] as string | undefined
        || (token as Record<string, unknown>)?.['ss-id-ent-edu'] as string | undefined;
      if (entidadId) {
        topics.push(`/topic/notificaciones/entidad/${entidadId}`);
      }
    }

    return merge(topics.map((t) => this.ws.subscribeTopic(t)));
  }
}
