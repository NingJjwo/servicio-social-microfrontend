import { Component, signal, computed, inject, OnInit, OnDestroy, DestroyRef, ElementRef, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ChatService } from '../../services/chat/chat.service';
import { WebsocketService } from '../../services/infra/websocket.service';
import { AuthService } from 'shared-auth';
import { SalaChat, MensajeChat } from '../../models/chat/chat.model';
import { CHAT_CONTACTS, ChatContact } from '../../chat/chat-contacts.token';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-chat-widget',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    InputTextModule,
    BadgeModule,
    AvatarModule,
    DialogModule,
    SelectModule,
    FormsModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './chat-widget.component.html',
  styleUrl: './chat-widget.component.scss'
})
export class ChatWidgetComponent implements OnInit, OnDestroy {
  private chatService = inject(ChatService);
  private wsService = inject(WebsocketService);
  private authService = inject(AuthService);
  private contactsProvider = inject(CHAT_CONTACTS);
  private messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isOpen = signal(false);
  readonly activeView = signal<'LIST' | 'CHAT'>('LIST');
  readonly salas = signal<SalaChat[]>([]);
  readonly mensajes = signal<MensajeChat[]>([]);
  readonly currentSala = signal<SalaChat | null>(null);

  readonly newMessage = signal('');
  readonly isConnected = computed(() => this.wsService.connected());

  readonly showNewRoomModal = signal(false);
  readonly availableContacts = signal<ChatContact[]>([]);
  readonly selectedContact = signal<ChatContact | null>(null);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly currentUserId = signal('');
  currentUserRoles: string[] = [];
  ssIdEntEdu = '';  // ID de la entidad educativa asociada al usuario
  idEntSs = '';     // ID de la entidad de servicio social asociada al usuario

  ngOnInit() {
    this.wsService.connect();
    this.loadUserData();
    this.loadSalas();
  }

  ngOnDestroy() {
    this.wsService.disconnect();
  }

  toggleChat() {
    this.isOpen.set(!this.isOpen());
    if (this.isOpen() && this.salas().length === 0) {
      this.loadSalas();
    }
  }

  loadUserData() {
    const payload = this.authService.currentUser();
    const rawId = payload?.['ss-id'];
    this.currentUserId.set(Array.isArray(rawId) ? rawId[0] : rawId || '');
    this.currentUserRoles = this.authService.getUserRoles();
  }

  loadSalas() {
    this.chatService.getSalas().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (salas) => {
        this.salas.set(salas);
        salas.forEach(sala => this.subscribeToSala(sala.id));
      },
      error: (err) => console.error('Error cargando salas', err)
    });
  }

  subscribeToSala(salaId: string) {
    this.wsService.subscribeSala(salaId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(msg => {
      // If we are in this room, append message
      if (this.currentSala()?.id === salaId) {
        this.mensajes.update(msgs => [...msgs, msg]);
        this.scrollToBottom();
      }
      // Update last message in list
      this.salas.update(salas => salas.map(s => {
        if (s.id === salaId) {
          return { ...s, ultimoMensaje: msg, mensajesNoLeidos: (this.currentSala()?.id !== salaId) ? (s.mensajesNoLeidos || 0) + 1 : 0 };
        }
        return s;
      }));
    });
  }

  openSala(sala: SalaChat) {
    this.currentSala.set(sala);
    this.activeView.set('CHAT');
    this.loadMensajes(sala.id);

    // Reset unread count
    this.salas.update(salas => salas.map(s => s.id === sala.id ? { ...s, mensajesNoLeidos: 0 } : s));
  }

  loadMensajes(salaId: string) {
    this.chatService.getMensajes(salaId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (msgs) => {
        this.mensajes.set(msgs);
        this.scrollToBottom();
      },
      error: (err) => console.error('Error cargando mensajes', err)
    });
  }

  backToList() {
    this.activeView.set('LIST');
    this.currentSala.set(null);
  }

  sendMessage() {
    const text = this.newMessage().trim();
    const salaId = this.currentSala()?.id;
    if (!text && !this.selectedFile) return;
    if (!salaId) return;

    if (this.selectedFile) {
      this.chatService.enviarMensajeArchivo(salaId, this.selectedFile, text).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.newMessage.set('');
          this.removeFile();
        },
        error: (err) => {
          console.error('Error enviando archivo', err);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo enviar el archivo' });
        }
      });
    } else {
      this.chatService.enviarMensajeTexto(salaId, text).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.newMessage.set('');
        },
        error: (err) => {
          console.error('Error enviando mensaje', err);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo enviar el mensaje' });
        }
      });
    }
  }

  selectedFile: File | null = null;
  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.selectedFile = file;
    }
  }
  removeFile() {
    this.selectedFile = null;
    if (this.fileInput?.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
  }

  abrirArchivo(fileName: string) {
    if (!fileName) return;
    this.chatService.getArchivo(fileName).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: (err) => {
        console.error('Error al abrir archivo:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo abrir el archivo adjunto.'
        });
      }
    });
  }

  getFileName(archivo: string): string {
    if (!archivo) return '';
    return archivo.split('/').pop()?.split('\\').pop() || archivo;
  }

  getSalaName(sala: SalaChat): string {
    if (this.currentUserId() === sala.estudianteId) {
      return sala.entidadNombre || 'Entidad';
    } else {
      return sala.estudianteNombre || 'Estudiante';
    }
  }

  openNewRoomModal() {
    this.showNewRoomModal.set(true);
    this.selectedContact.set(null);
    this.availableContacts.set([]);

    this.contactsProvider.loadContacts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (contacts) => this.availableContacts.set(contacts),
      error: () => this.availableContacts.set([]),
    });
  }

  createRoom() {
    const contact = this.selectedContact();
    if (!contact) return;

    // El contact tiene estudianteId y entidadId según el rol
    const estudianteId: string = contact.estudianteId || contact.id;
    const entidadId: string = contact.entidadId || contact.id;

    this.chatService.crearSala(estudianteId, entidadId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (sala) => {
        this.showNewRoomModal.set(false);
        const existing = this.salas().find(s => s.id === sala.id);
        if (!existing) {
          this.salas.update(salas => [...salas, sala]);
          this.subscribeToSala(sala.id);
        }
        this.openSala(sala);
      },
      error: (err) => {
        console.error('Error creando sala', err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear la sala' });
      }
    });
  }

  scrollToBottom() {
    setTimeout(() => {
      if (this.messagesContainer) {
        const el = this.messagesContainer.nativeElement;
        el.scrollTop = el.scrollHeight;
      }
    }, 100);
  }
}
