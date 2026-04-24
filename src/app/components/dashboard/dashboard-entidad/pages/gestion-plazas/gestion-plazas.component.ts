import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { OfertaEntidadService } from '@services/oferta-entidad.service';
import { OfertaEntidad } from '@models/oferta-entidad.model';
import { AuthService } from 'feature-auth';
import { UsuarioService } from '@services/usuario.service';
import { ModalPlazaComponent } from '../../../../modals/modal-plaza/modal-plaza.component';

@Component({
  selector: 'app-gestion-plazas',
  standalone: true,
  imports: [CommonModule, ButtonModule, ToastModule, TagModule, DynamicDialogModule],
  providers: [DialogService],
  templateUrl: './gestion-plazas.component.html'
})
export class GestionPlazasComponent implements OnInit {
  private readonly ofertaService = inject(OfertaEntidadService);
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);

  readonly ofertas = signal<OfertaEntidad[]>([]);
  private entidadId: string | null = null;

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    const tokenPayload = this.authService.currentUser();
    console.log('🔑 Token Payload completo:', tokenPayload);

    let ssId = (tokenPayload as any)?.['ss-id'];
    if (Array.isArray(ssId)) ssId = ssId[0];

    // Keycloak mapeó el ID Entidad como ss-id-ent-edu según la captura
    let tokenEntidadId = (tokenPayload as any)?.['ss-id-ent-edu'] || (tokenPayload as any)?.['id_ent_ss'];
    if (Array.isArray(tokenEntidadId)) tokenEntidadId = tokenEntidadId[0];

    let correo = (tokenPayload as any)?.['email'] || (tokenPayload as any)?.['preferred_username'];

    console.log('📌 ssId extraído:', ssId);
    console.log('📌 tokenEntidadId extraído:', tokenEntidadId);
    console.log('📌 correo extraído:', correo);

    if (tokenEntidadId) {
      this.entidadId = tokenEntidadId;
      console.log('✅ Usando entidadId del token:', this.entidadId);
      this.cargarOfertas(this.entidadId!);
    } else if (ssId) {
      this.usuarioService.getUsuario(ssId).subscribe({
        next: (usr) => this.procesarUsuario(usr),
        error: (err) => console.error('❌ Error al llamar a getUsuario:', err)
      });
    } else if (correo) {
      console.log('⚠️ Token no tiene UUIDs, buscando por correo:', correo);
      this.usuarioService.getUsuarioByCorreo(correo).subscribe({
        next: (usr) => this.procesarUsuario(usr),
        error: (err) => console.error('❌ Error al llamar a getUsuarioByCorreo:', err)
      });
    } else {
       this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Sesión inválida (sin correo ni UUID).' });
    }
  }

  private procesarUsuario(usr: any) {
    console.log('👤 Respuesta del API:', usr);
    if (usr.idEntidadSs) {
      this.entidadId = usr.idEntidadSs;
      console.log('✅ Usando entidadId del API:', this.entidadId);
      this.cargarOfertas(this.entidadId!);
    } else {
      console.warn('❌ El usuario del API no tiene idEntidadSs');
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'El usuario no está asociado a una entidad receptora.' });
    }
  }

  openNuevaPlaza() {
    if (!this.entidadId) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo identificar su entidad' });
      return;
    }
    const ref = this.dialogService.open(ModalPlazaComponent, {
      header: 'Nueva Plaza',
      width: '600px',
      data: {
        entidadId: this.entidadId
      }
    });

    if (ref) {
      ref.onClose.subscribe(result => {
        if (result) {
          this.cargarOfertas(this.entidadId!);
          this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Plaza creada exitosamente' });
        }
      });
    }
  }

  openEditarPlaza(oferta: OfertaEntidad) {
    const ref = this.dialogService.open(ModalPlazaComponent, {
      header: 'Editar Plaza',
      width: '600px',
      data: {
        oferta,
        entidadId: this.entidadId
      }
    });

    if (ref) {
      ref.onClose.subscribe(result => {
        if (result) {
          this.cargarOfertas(this.entidadId!);
          this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Plaza actualizada exitosamente' });
        }
      });
    }
  }

  cargarOfertas(entidadId: string) {
    this.ofertaService.getByEntidadSs(entidadId).subscribe(data => {
      this.ofertas.set(data);
    });
  }

  irAPlaza(ofertaId: string) {
    this.router.navigate(['/entidad/plazas', ofertaId]);
  }
}
