import { Injectable, inject } from '@angular/core';
import { merge, Observable } from 'rxjs';
import { AuthService } from 'shared-auth';
import { WebsocketService } from '../infra/websocket.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationLiveService {
  private readonly ws = inject(WebsocketService);
  private readonly authService = inject(AuthService);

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
