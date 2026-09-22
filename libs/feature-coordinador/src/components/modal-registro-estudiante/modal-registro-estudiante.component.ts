import { Component, inject, resource, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DynamicDialogRef } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { RegistrationService, TipoIdentificacion, RegisterRequest, AuthService } from 'shared-auth';
import { RegisterFormComponent } from 'shared-auth';
import { CatalogService } from '@services/catalogo/catalog.service';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { firstValueFrom, lastValueFrom, of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { GradoService } from '../../services/grado.service';
import { Grado } from '../../models/grado.model';

@Component({
  selector: 'app-modal-registro-estudiante',
  standalone: true,
  imports: [CommonModule, ButtonModule, RegisterFormComponent],
  templateUrl: './modal-registro-estudiante.component.html'
})
export class ModalRegistroEstudianteComponent {
  private readonly ref = inject(DynamicDialogRef);
  private readonly registrationService = inject(RegistrationService);
  private readonly catalogService = inject(CatalogService);
  private readonly gradoService = inject(GradoService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly messageService = inject(MessageService);
  private readonly authService = inject(AuthService);

  readonly loading = signal(false);
  readonly registeredCredentials = signal<{ username: string, password: string } | null>(null);

  readonly idTypesResource = resource<TipoIdentificacion[], unknown>({
    loader: () => lastValueFrom(this.catalogService.getTiposIdentificacion().pipe(
      timeout(15000),
      catchError(() => of([]))
    ))
  });

  readonly gradosResource = resource<Grado[], unknown>({
    loader: () => lastValueFrom(this.gradoService.getGrados().pipe(
      timeout(15000),
      catchError(() => of([]))
    ))
  });

  async onRegister(formData: RegisterRequest) {
    this.loading.set(true);

    const tempPassword = this.generateTempPassword();
    const payload = formData;
    payload.clave = tempPassword;

    const user = this.authService.currentUser();
    const userId = user?.['ss-id'];

    if (!userId) {
      this.loading.set(false);
      this.messageService.add({ severity: 'error', summary: 'Acceso Denegado', detail: 'No se encontró el ID del usuario en el token.' });
      return;
    }

    try {
      const profile = await firstValueFrom(this.usuarioService.getUsuario(userId));

      if (!profile.entidadEducativa) {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Acceso Denegado', detail: 'Tu perfil no está vinculado a ninguna entidad educativa.' });
        return;
      }

      
      payload.idEntidadEducativa = profile.entidadEducativa;
      
      await firstValueFrom(this.registrationService.register(payload));

      this.registeredCredentials.set({
        username: payload.correo,
        password: tempPassword
      });

      this.loading.set(false);
    } catch (err: unknown) {
      this.loading.set(false);
      const detail = (err as { error?: { message?: string } }).error?.message || 'Error al registrar estudiante.';
      this.messageService.add({ severity: 'error', summary: 'Error', detail });
    }
  }

  copyToClipboard(text: string, field: string) {
    if (!text) return;

    navigator.clipboard.writeText(text).then(() => {
      this.messageService.add({
        severity: 'success',
        summary: 'Copiado',
        detail: `${field} copiado al portapapeles`,
        life: 3000
      });
    }).catch(() => {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: `${field} no se pudo copiar al portapapeles`,
        life: 3000
      });
    });
  }

  private generateTempPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const randomValues = new Uint32Array(8);
    crypto.getRandomValues(randomValues);
    let pass = '';
    for (let i = 0; i < 8; i++) {
      pass += chars[randomValues[i] % chars.length];
    }
    return pass + '!';
  }

  close(refresh = false) {
    this.ref.close(refresh);
  }
}
