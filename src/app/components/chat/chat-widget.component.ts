import { Component, signal, computed, inject, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatService } from '@services/chat.service';
import { WebsocketService } from '@services/websocket.service';
import { AuthService } from 'feature-auth';
import { UsuarioService } from '@services/usuario.service';
import { PostulacionService } from '@services/postulacion.service';
import { EstudianteService } from '@services/estudiante.service';
import { OfertaEntidadService } from '@services/oferta-entidad.service';
import { EntidadService } from '@services/entidad.service';
import { SalaChat, MensajeChat } from '@models/chat.model';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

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
  private usuarioService = inject(UsuarioService);
  private postulacionService = inject(PostulacionService);
  private estudianteService = inject(EstudianteService);
  private ofertaEntidadService = inject(OfertaEntidadService);
  private entidadService = inject(EntidadService);
  private messageService = inject(MessageService);

  readonly isOpen = signal(false);
  readonly activeView = signal<'LIST' | 'CHAT'>('LIST');
  readonly salas = signal<SalaChat[]>([]);
  readonly mensajes = signal<MensajeChat[]>([]);
  readonly currentSala = signal<SalaChat | null>(null);

  readonly newMessage = signal('');
  readonly isConnected = computed(() => this.wsService.connected());

  readonly showNewRoomModal = signal(false);
  readonly availableContacts = signal<any[]>([]);
  readonly selectedContact = signal<any>(null);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  currentUserId: string = '';
  currentUserRoles: string[] = [];
  ssIdEntEdu: string = '';  // ID de la entidad educativa asociada al usuario
  idEntSs: string = '';     // ID de la entidad de servicio social asociada al usuario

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
    this.currentUserId = Array.isArray(rawId) ? rawId[0] : rawId || '';
    this.currentUserRoles = this.authService.getUserRoles();
  }

  loadSalas() {
    this.chatService.getSalas().subscribe({
      next: (salas) => {
        this.salas.set(salas);
        // Subscribe to all rooms for notifications
        salas.forEach(sala => this.subscribeToSala(sala.id));
      },
      error: (err) => console.error('Error cargando salas', err)
    });
  }

  subscribeToSala(salaId: string) {
    this.wsService.subscribeSala(salaId).subscribe(msg => {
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
    this.chatService.getMensajes(salaId).subscribe({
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
      this.chatService.enviarMensajeArchivo(salaId, this.selectedFile, text).subscribe({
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
      this.chatService.enviarMensajeTexto(salaId, text).subscribe({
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
  onFileSelected(event: any) {
    const file = event.target.files[0];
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
    this.chatService.getArchivo(fileName).subscribe({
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
    if (this.currentUserId === sala.estudianteId) {
      return sala.entidadNombre || 'Entidad';
    } else {
      return sala.estudianteNombre || 'Estudiante';
    }
  }

  openNewRoomModal() {
    this.showNewRoomModal.set(true);
    this.selectedContact.set(null);
    this.availableContacts.set([]);

    // Always resolve user from API to get entity IDs fresh
    this.usuarioService.getUsuario(this.currentUserId).subscribe({
      next: (user) => this.loadContactsForRole(user),
      error: () => this.availableContacts.set([])
    });
  }

  private loadContactsForRole(user: any) {
    const roles = this.currentUserRoles.map(r => r.toLowerCase());

    // ── ROL: ESTUDIANTE ──────────────────────────────────────────────────────
    if (roles.includes('estudiante')) {
      const contacts: any[] = [];

      // 1. Entidad Educativa: obtener por usuario.entidadEducativa
      const entEduId = user.entidadEducativa;
      if (entEduId) {
        this.entidadService.getById(entEduId).subscribe({
          next: (entidad) => {
            contacts.push({ id: entEduId, name: entidad.nombre || 'Entidad Educativa', type: 'ENTIDAD_EDUCATIVA', estudianteId: this.currentUserId });
          },
          error: () => {
            contacts.push({ id: entEduId, name: 'Entidad Educativa', type: 'ENTIDAD_EDUCATIVA', estudianteId: this.currentUserId });
          }
        });
      }

      // 2. Entidad SS: postulacion.getByEstudiante -> estado true -> oferta.idEntidad
      this.postulacionService.getByEstudiante(this.currentUserId).subscribe({
        next: (posts) => {
          const aceptada = posts.find(p => p.estado === true);
          if (aceptada?.idOfertaEntSs) {
            this.ofertaEntidadService.getById(aceptada.idOfertaEntSs).subscribe({
              next: (oferta) => {
                if (oferta?.idEntidad) {
                  contacts.push({ id: oferta.idEntidad, name: oferta.nombreEntidad || 'Entidad SS', type: 'ENTIDAD_SS', estudianteId: this.currentUserId });
                }
                this.availableContacts.set([...contacts]);
              },
              error: () => this.availableContacts.set([...contacts])
            });
          } else {
            this.availableContacts.set([...contacts]);
          }
        },
        error: () => this.availableContacts.set([...contacts])
      });

      // ── ROL: ENTIDAD (SS) ─────────────────────────────────────────────────
    } else if (roles.includes('entidad')) {
      const entidadSsId = user.idEntidadSs;
      if (!entidadSsId) {
        console.warn('[ChatWidget] ENTIDAD: No se encontró idEntidadSs en el usuario');
        this.availableContacts.set([]);
        return;
      }

      // 1. Obtener todas las ofertas de esta entidad SS
      this.ofertaEntidadService.getByEntidadSs(entidadSsId).subscribe({
        next: (ofertas) => {
          if (ofertas.length === 0) { this.availableContacts.set([]); return; }
          const allContacts: any[] = [];
          const studentQueries: Observable<any>[] = [];

          let processedOffers = 0;
          ofertas.forEach(oferta => {
            // 2. Por cada oferta, obtener postulaciones aceptadas
            this.postulacionService.getByOfertaId(oferta.id).subscribe({
              next: (posts) => {
                const aceptados = posts.filter(p => p.estado === true);
                aceptados.forEach(p => {
                  if (p.idEstudiante && !allContacts.find(c => c.id === p.idEstudiante)) {
                    // Push a placeholder first so we track it
                    const placeholder = { id: p.idEstudiante, name: 'Cargando...', type: 'ESTUDIANTE', entidadId: entidadSsId };
                    allContacts.push(placeholder);

                    // Create query to get actual student name
                    const query = this.usuarioService.getUsuario(p.idEstudiante).pipe(
                      map((studentUser: any) => {
                        placeholder.name = `${studentUser.nombres} ${studentUser.apellidos}`;
                        return placeholder;
                      }),
                      catchError(() => {
                        placeholder.name = 'Estudiante';
                        return of(placeholder);
                      })
                    );
                    studentQueries.push(query);
                  }
                });
              },
              error: () => { },
              complete: () => {
                processedOffers++;
                if (processedOffers === ofertas.length) {
                  if (studentQueries.length > 0) {
                    forkJoin(studentQueries).subscribe(() => {
                      this.availableContacts.set([...allContacts]);
                    });
                  } else {
                    this.availableContacts.set([]);
                  }
                }
              }
            });
          });
        },
        error: () => this.availableContacts.set([])
      });

      // ── ROL: COORDINADOR ─────────────────────────────────────────────────
    } else if (roles.includes('coordinador')) {
      const entEduId = user.entidadEducativa;
      if (!entEduId) {
        console.warn('[ChatWidget] COORDINADOR: No se encontró entidadEducativa en el usuario');
        this.availableContacts.set([]);
        return;
      }

      this.estudianteService.getAllEstudiantes(entEduId).subscribe({
        next: (estudiantes) => {
          const contacts = estudiantes.map(e => ({
            id: e.id,
            name: `${e.nombres} ${e.apellidos}`,
            type: 'ESTUDIANTE',
            entidadId: entEduId
          }));
          this.availableContacts.set(contacts);
        },
        error: (err) => {
          console.error('[ChatWidget] Error cargando estudiantes para coordinador', err);
          this.availableContacts.set([]);
        }
      });
    }
  }

  createRoom() {
    const contact = this.selectedContact();
    if (!contact) return;

    // El contact tiene estudianteId y entidadId según el rol
    const estudianteId: string = contact.estudianteId || contact.id;
    const entidadId: string = contact.entidadId || contact.id;

    this.chatService.crearSala(estudianteId, entidadId).subscribe({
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
