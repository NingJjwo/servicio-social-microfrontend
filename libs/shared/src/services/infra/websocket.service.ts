import { Injectable, signal, inject } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { AuthService } from 'shared-auth';
import { environment } from '@env/environment';
import { MensajeChat } from '../../models/chat/chat.model';
import { Subject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WebsocketService {
  private authService = inject(AuthService);
  private stompClient: Client | null = null;
  private readonly wsUrl = environment.wsUrl;

  // Mapping of salaId to their respective message streams
  private messageSubjects = new Map<string, Subject<MensajeChat>>();
  private subscriptions = new Map<string, StompSubscription>();

  readonly connected = signal<boolean>(false);

  constructor() {
    // Determine the base protocol dynamically based on window.location
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    // We construct the url. If wsUrl is absolute it remains absolute, if relative it gets prepended with current host
    let brokerUrl = this.wsUrl;
    if (this.wsUrl.startsWith('/')) {
      brokerUrl = `${protocol}//${host}${this.wsUrl}`;
    }

    this.stompClient = new Client({
      brokerURL: brokerUrl,
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: (_str) => {
        // STOMP debug silenciado en este entorno; activar para diagnóstico.
      }
    });

    this.stompClient.onConnect = (frame) => {
      this.connected.set(true);
      this.resubscribeAll();
    };

    this.stompClient.onStompError = (_frame) => {
      // Error STOMP ya reflejado en connected=false vía onWebSocketClose.
    };

    this.stompClient.onWebSocketError = (_event) => {
      // Error de socket ya reflejado en connected=false vía onWebSocketClose.
    };

    this.stompClient.onWebSocketClose = () => {
      this.connected.set(false);
    };
  }

  connect(): void {
    const token = this.authService.getToken();
    if (token && this.stompClient && !this.stompClient.active) {
      // Connect with JWT in headers as required by backend (WebSocketSecurityInterceptor)
      this.stompClient.connectHeaders = {
        Authorization: 'Bearer ' + token
      };
      this.stompClient.activate();
    }
  }

  disconnect(): void {
    if (this.stompClient && this.stompClient.active) {
      this.stompClient.deactivate();
      this.subscriptions.clear();
      this.connected.set(false);
    }
  }

  subscribeSala(salaId: string): Observable<MensajeChat> {
    if (!this.messageSubjects.has(salaId)) {
      this.messageSubjects.set(salaId, new Subject<MensajeChat>());
    }

    if (this.connected() && !this.subscriptions.has(salaId)) {
      this.doSubscribe(salaId);
    }

    return this.messageSubjects.get(salaId)!.asObservable();
  }

  unsubscribeSala(salaId: string): void {
    const sub = this.subscriptions.get(salaId);
    if (sub) {
      sub.unsubscribe();
      this.subscriptions.delete(salaId);
    }
  }

  private doSubscribe(salaId: string): void {
    if (!this.stompClient || !this.stompClient.active) return;

    const topic = `/topic/salas/${salaId}`;
    const subscription = this.stompClient.subscribe(topic, (message: IMessage) => {
      if (message.body) {
        try {
          const parsedMessage = JSON.parse(message.body) as MensajeChat;
          const subject = this.messageSubjects.get(salaId);
          if (subject) {
            subject.next(parsedMessage);
          }
        } catch {
          // Mensaje WS malformado: se descarta sin romper el stream.
        }
      }
    });

    this.subscriptions.set(salaId, subscription);
  }

  private notificationSubjects = new Map<string, Subject<unknown>>();

  subscribeTopic(topic: string): Observable<unknown> {
    if (!this.notificationSubjects.has(topic)) {
      this.notificationSubjects.set(topic, new Subject<unknown>());
    }

    if (this.connected() && !this.subscriptions.has(topic)) {
      this.doSubscribeTopic(topic);
    }

    return this.notificationSubjects.get(topic)!.asObservable();
  }

  unsubscribeTopic(topic: string): void {
    const sub = this.subscriptions.get(topic);
    if (sub) {
      sub.unsubscribe();
      this.subscriptions.delete(topic);
    }
  }

  private doSubscribeTopic(topic: string): void {
    if (!this.stompClient || !this.stompClient.active) return;

    const subscription = this.stompClient.subscribe(topic, (message: IMessage) => {
      if (message.body) {
        try {
          const parsed = JSON.parse(message.body);
          const subject = this.notificationSubjects.get(topic);
          if (subject) {
            subject.next(parsed);
          }
        } catch {
          // Mensaje WS malformado: se descarta sin romper el stream.
        }
      }
    });

    this.subscriptions.set(topic, subscription);
  }

  private resubscribeAll(): void {
    this.subscriptions.clear();
    for (const salaId of this.messageSubjects.keys()) {
      this.doSubscribe(salaId);
    }
    for (const topic of this.notificationSubjects.keys()) {
      this.doSubscribeTopic(topic);
    }
  }
}
