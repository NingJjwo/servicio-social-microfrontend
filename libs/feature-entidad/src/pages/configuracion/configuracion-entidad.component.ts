import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { EntidadService } from '@services/entidades/entidad.service';
import { AuthService } from 'shared-auth';
import { Usuario } from '@models/usuarios/usuario.model';
import { Entidad } from '@models/entidades/entidad.model';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-configuracion-entidad',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    CardModule,
    InputTextModule,
    ButtonModule,
    ToastModule,
    TooltipModule,
    TagModule
  ],
  providers: [MessageService],
  templateUrl: './configuracion-entidad.component.html'
})
export class ConfiguracionEntidadComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly entidadService = inject(EntidadService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);
  private readonly backendUrl = environment.apiUrl.replace('/api', '');

  readonly usuario = signal<Usuario | null>(null);
  readonly entidad = signal<Entidad | null>(null);
  readonly entidadLogoUrl = signal<string | null>(null);

  readonly loading = signal(false);
  readonly loadingEntidad = signal(false);
  readonly savingProfile = signal(false);
  readonly uploadingImage = signal(false);

  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly isDragOver = signal(false);

  profileForm!: FormGroup;

  readonly entidadNombre = computed(() => {
    return this.entidad()?.nombre || this.usuario()?.entidadSs || 'Entidad Receptora';
  });

  ngOnInit() {
    this.initForm();
    this.loadData();
  }

  private initForm() {
    this.profileForm = this.fb.group({
      nombres: ['', [Validators.required]],
      apellidos: ['', [Validators.required]],
      correo: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required]],
      direccion: ['', [Validators.required]]
    });
  }

  private getSsId(): string | null {
    const payload = this.authService.currentUser();
    const ssId = payload?.['ss-id'];
    return Array.isArray(ssId) ? ssId[0] : ssId || null;
  }

  private getEntidadId(): string | null {
    const payload = this.authService.currentUser();
    const entId = payload?.['ss-id-ent-edu'] || payload?.['id_ent_ss'];
    return Array.isArray(entId) ? entId[0] : entId || null;
  }

  private loadData() {
    const ssId = this.getSsId();
    const tokenEntidadId = this.getEntidadId();

    if (ssId) {
      this.loading.set(true);
      this.usuarioService.getUsuario(ssId).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (usr) => {
          this.usuario.set(usr);
          this.profileForm.patchValue(usr);
          this.loading.set(false);

          const entId = tokenEntidadId || usr.idEntidadSs;
          if (entId) {
            this.loadEntidad(entId);
          }
        },
        error: () => this.loading.set(false)
      });
    } else if (tokenEntidadId) {
      this.loadEntidad(tokenEntidadId);
    }
  }

  private loadEntidad(entidadId: string) {
    this.loadingEntidad.set(true);
    this.entidadService.getById(entidadId).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: async (ent) => {
        this.entidad.set(ent);
        this.loadingEntidad.set(false);
        const imgUrl = ent.imageUrl || ent.image;
        if (imgUrl) {
          const authUrl = await this.fetchAuthenticatedImage("/api/images/" + imgUrl);
          this.entidadLogoUrl.set(authUrl);
        }
      },
      error: (err) => {
        this.loadingEntidad.set(false);
        console.error('Error cargando entidad:', err);
      }
    });
  }

  private async fetchAuthenticatedImage(imageUrl: string): Promise<string> {
    if (!imageUrl) return '';
    const fullUrl = imageUrl.startsWith('http') ? imageUrl : `${this.backendUrl}${imageUrl}`;
    try {
      return await firstValueFrom(this.authService.getAuthenticatedImage(fullUrl));
    } catch (error) {
      console.error('Error fetching authenticated image:', error);
      return fullUrl;
    }
  }

  updateProfile() {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const ssId = this.getSsId();
    if (!ssId) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se identificó la sesión del usuario' });
      return;
    }

    this.savingProfile.set(true);
    this.usuarioService.updateUsuario(ssId, this.profileForm.value).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (usr) => {
        this.usuario.set(usr);
        this.savingProfile.set(false);
        this.messageService.add({
          severity: 'success',
          summary: 'Éxito',
          detail: 'Perfil actualizado correctamente'
        });
      },
      error: () => {
        this.savingProfile.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo actualizar el perfil'
        });
      }
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);

    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  private handleFile(file: File) {
    if (!file.type.startsWith('image/')) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Formato no admitido',
        detail: 'Por favor selecciona un archivo de imagen válido (PNG, JPG, JPEG, WEBP).'
      });
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSize) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Archivo muy grande',
        detail: 'La imagen no debe superar los 5 MB.'
      });
      return;
    }

    this.selectedFile.set(file);
    const reader = new FileReader();
    reader.onload = () => {
      this.previewUrl.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  clearSelectedFile() {
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  subirImagen() {
    const file = this.selectedFile();
    const ent = this.entidad();
    const entidadId = ent?.id || this.getEntidadId() || this.usuario()?.idEntidadSs;

    if (!file) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Atención',
        detail: 'Debes seleccionar una imagen para subir.'
      });
      return;
    }

    if (!entidadId) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se encontró la entidad asociada a tu cuenta.'
      });
      return;
    }

    this.uploadingImage.set(true);
    this.entidadService.guardarImagen(entidadId, file).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: async (entidadActualizada) => {
        this.uploadingImage.set(false);
        this.entidad.set(entidadActualizada);
        this.selectedFile.set(null);

        const imgUrl = entidadActualizada.imageUrl || entidadActualizada.image;
        if (imgUrl) {
          const authUrl = await this.fetchAuthenticatedImage("api/images/" + imgUrl);
          this.entidadLogoUrl.set(authUrl);
        } else if (this.previewUrl()) {
          this.entidadLogoUrl.set(this.previewUrl());
        }
        this.previewUrl.set(null);

        this.messageService.add({
          severity: 'success',
          summary: 'Imagen Actualizada',
          detail: 'La imagen de la institución ha sido guardada exitosamente.'
        });
      },
      error: (err) => {
        this.uploadingImage.set(false);
        console.error('Error subiendo imagen de la entidad:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error al subir',
          detail: 'No se pudo subir la imagen. Por favor intenta de nuevo.'
        });
      }
    });
  }
}
