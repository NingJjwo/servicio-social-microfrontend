import { Component, OnInit, DestroyRef, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { DialogService, DynamicDialogModule, DynamicDialogRef } from 'primeng/dynamicdialog';
import { OfertaEntidadService } from '@services/ofertas/oferta-entidad.service';
import { OfertaEntidad } from '@models/ofertas/oferta-entidad.model';
import { AuthService } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { ModalPlazaComponent } from '../../components/modal-plaza/modal-plaza.component';
import { AnuncioService } from '@services/anuncios/anuncio.service';
import { EntidadService } from '@services/entidades/entidad.service';
import { AnuncioResponse } from '@models/anuncios/anuncio.model';
import { DashboardEntidad } from '@models/entidades/entidad.model';
import { HORAS_REQUERIDAS } from '../../utils/progreso.utils';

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
  private readonly anuncioService = inject(AnuncioService);
  private readonly entidadService = inject(EntidadService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ofertas = signal<OfertaEntidad[]>([]);
  readonly anuncios = signal<AnuncioResponse[]>([]);
  readonly resumenEntidad = signal<DashboardEntidad | null>(null);
  readonly cargandoResumen = signal<boolean>(false);
  readonly horasRequeridas = HORAS_REQUERIDAS;
  private entidadId: string | null = null;

  ngOnInit() {
    this.cargarDatos();
    this.cargarAnuncios();
  }

  private extraerIdEntidad(tokenPayload: any): string | null {
    const tokenEntidadId = tokenPayload?.['ss-id-ent-edu'] || tokenPayload?.['id_ent_ss'];
    return Array.isArray(tokenEntidadId) ? tokenEntidadId[0] : tokenEntidadId || null;
  }

  private extraerSsId(tokenPayload: any): string | null {
    const ssId = tokenPayload?.['ss-id'];
    return Array.isArray(ssId) ? ssId[0] : ssId || null;
  }

  private extraerCorreo(tokenPayload: any): string | null {
    return tokenPayload?.email || tokenPayload?.preferred_username || null;
  }

  cargarDatos() {
    const tokenPayload = this.authService.currentUser();
    const ssId = this.extraerSsId(tokenPayload);
    const tokenEntidadId = this.extraerIdEntidad(tokenPayload);
    const correo = this.extraerCorreo(tokenPayload);

    if (tokenEntidadId) {
      this.entidadId = tokenEntidadId;
      this.cargarOfertas(this.entidadId!);
      this.cargarResumen(this.entidadId!);
    } else if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr) => this.procesarUsuario(usr),
        error: (err) => console.error('Error al llamar a getUsuario:', err)
      });
    } else if (correo) {
      this.usuarioService.getUsuarioByCorreo(correo).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr) => this.procesarUsuario(usr),
        error: (err) => console.error('Error al llamar a getUsuarioByCorreo:', err)
      });
    } else {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Sesión inválida (sin correo ni UUID).' });
    }
  }

  private procesarUsuario(usr: Usuario) {
    if (usr.idEntidadSs) {
      this.entidadId = usr.idEntidadSs;
      this.cargarOfertas(this.entidadId!);
      this.cargarResumen(this.entidadId!);
    } else {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'El usuario no está asociado a una entidad receptora.' });
    }
  }

  cargarResumen(entidadId?: string) {
    this.cargandoResumen.set(true);
    this.entidadService.getDashboardResumen(entidadId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resumen) => {
        this.resumenEntidad.set(resumen);
        this.cargandoResumen.set(false);
      },
      error: (err) => {
        console.error('Error al obtener resumen de entidad:', err);
        this.cargandoResumen.set(false);
      }
    });
  }

  openNuevaPlaza() {
    if (!this.entidadId) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo identificar su entidad' });
      return;
    }
    this.abrirDialogPlaza(
      'Nueva Convocatoria',
      { entidadId: this.entidadId },
      'Convocatoria creada exitosamente'
    );
  }

  openEditarPlaza(oferta: OfertaEntidad) {
    this.abrirDialogPlaza(
      'Actualizar Convocatoria',
      { oferta, entidadId: this.entidadId },
      'Convocatoria actualizada exitosamente'
    );
  }

  private abrirDialogPlaza(header: string, data: any, successMessage: string): void {
    const ref = this.dialogService.open(ModalPlazaComponent, {
      header,
      width: '600px',
      data
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(result => {
      if (result) {
        this.cargarOfertas(this.entidadId!);
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: successMessage });
      }
    });
  }

  cargarOfertas(entidadId: string) {
    this.ofertaService.getByEntidadSs(entidadId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(data => {
      this.ofertas.set(data);
    });
  }

  irAPlaza(ofertaId: string) {
    this.router.navigate(['/entidad/plazas', ofertaId]);
  }

  private cargarAnuncios(): void {
    this.anuncioService.getAnuncios().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp: AnuncioResponse[]) => this.anuncios.set(resp),
      error: (err) => console.error('Error fetching anuncios:', err)
    });
  }

  marcarAnuncioLeido(anuncio: AnuncioResponse): void {
    if (anuncio.leido) return;
    this.anuncioService.marcarComoLeido(anuncio.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.anuncios.update(list => list.map(a => a.id === anuncio.id ? { ...a, leido: true } : a));
      }
    });
  }

  readonly unreadUrgentAnuncio = computed(() =>
    this.anuncios().find(a => a.urgente && !a.leido)
  );

  readonly anunciosPendientes = computed(() =>
    this.anuncios().filter(a => !a.leido).length
  );
}
