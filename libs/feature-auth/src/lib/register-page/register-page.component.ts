import { Component, inject, input, signal, computed } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { FloatLabelModule } from 'primeng/floatlabel';
import { MessageService } from 'primeng/api';
import { RippleModule } from 'primeng/ripple';
import { ToastModule } from 'primeng/toast';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { RegistrationService, RegisterType, RegisterRequest, TipoIdentificacion } from 'feature-auth';
import { CatalogService } from '@services/catalog.service';
import { ConnectionService } from '@shared/resilience';
import { RegisterType, RegisterRequest, TipoIdentificacion, Entidad } from '../models/auth.model';
import { lastValueFrom } from 'rxjs';
import { resource } from '@angular/core';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    SelectModule,
    FloatLabelModule,
    ToastModule,
    CardModule,
    DividerModule,
    RouterLink,
    RippleModule
  ],
  providers: [MessageService],
  templateUrl: './register-page.component.html'
})
export class RegisterPageComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly registrationService = inject(RegistrationService);
  private readonly catalogService = inject(CatalogService);
  private readonly connection = inject(ConnectionService);
  private readonly messageService = inject(MessageService);
  private readonly location = inject(Location);

  readonly loading = signal(false);
  readonly type = input.required<RegisterType>();

  readonly idTypesResource = resource<TipoIdentificacion[], unknown>({
    loader: () => lastValueFrom(this.catalogService.getTiposIdentificacion())
  });

  readonly institutionsResource = resource<Entidad[], unknown>({
    loader: () => lastValueFrom(this.catalogService.getEntidades())
  });

  readonly educationalInstitutions = computed(() => {
    return (this.institutionsResource.value() || []).filter(e => e.tipo === 'EDUCATIVA');
  });

  constructor() {
    this.connection.reconnected$.subscribe(() => {
      this.idTypesResource.reload();
      this.institutionsResource.reload();
    });
  }

  readonly registerForm = this.fb.group({
    identificacion: ['', [Validators.required]],
    idTipoIdentificacion: ['', [Validators.required]],
    nombres: ['', [Validators.required, Validators.minLength(2)]],
    apellidos: ['', [Validators.required]],
    telefono: ['', [Validators.required]],
    direccion: ['', [Validators.required]],
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(6)]],
    idEntidadEducativa: ['']
  });

  async onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Por favor complete todos los campos correctamente'
      });
      return;
    }

    this.loading.set(true);

    try {
      const payload = this.registerForm.getRawValue() as RegisterRequest;
      await firstValueFrom(this.registrationService.register(payload));

      this.messageService.add({
        severity: 'success',
        summary: 'Éxito',
        detail: 'Usuario registrado correctamente. Redirigiendo...'
      });

      setTimeout(() => this.router.navigate(['/login']), 2000);
    } catch (err: any) {
      this.loading.set(false);
      const detail = err.error?.message || 'Error al conectar con el servidor. Verifica que el backend esté arriba.';
      this.messageService.add({ severity: 'error', summary: 'Error de registro', detail });
    }
  }

  goBack() {
    this.location.back();
  }
}
