import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DynamicDialogRef, DialogService } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageService } from 'primeng/api';
import { TipoIdentificacion } from 'shared-auth';
import { CatalogService } from '@services/catalogo/catalog.service';
import { AdminService, AdminUserCreateRequest } from '../../services/admin.service';

@Component({
  selector: 'app-modal-crear-usuario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonModule, InputTextModule, SelectModule],
  templateUrl: './modal-crear-usuario.component.html'
})
export class ModalCrearUsuarioComponent implements OnInit {
  private readonly ref = inject(DynamicDialogRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly adminService = inject(AdminService);
  private readonly catalogService = inject(CatalogService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tiposIdentificacion = signal<TipoIdentificacion[]>([]);
  readonly generoOptions = [
    { label: 'Masculino', value: 'Masculino' },
    { label: 'Femenino', value: 'Femenino' },
    { label: 'Otro', value: 'Otro' }
  ];
  readonly saving = signal(false);
  readonly credentials = signal<{ correo: string; clave: string } | null>(null);

  readonly form = this.fb.group({
    idTipoIdentificacion: ['', Validators.required],
    identificacion: ['', Validators.required],
    nombres: ['', [Validators.required, Validators.minLength(2)]],
    apellidos: ['', Validators.required],
    genero: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    telefono: ['', Validators.required],
    direccion: ['', Validators.required]
  });

  ngOnInit(): void {
    this.catalogService.getTiposIdentificacion()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (tipos) => this.tiposIdentificacion.set(tipos),
        error: () => this.messageService.add({
          severity: 'error',
          summary: 'Catálogo no disponible',
          detail: 'No se pudieron cargar los tipos de identificación.'
        })
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const clave = this.generateTemporaryPassword();
    const request: AdminUserCreateRequest = {
      ...this.form.getRawValue(),
      clave
    };

    this.saving.set(true);
    this.adminService.createUser(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.credentials.set({ correo: request.correo, clave });
          this.saving.set(false);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'No se pudo crear el usuario',
            detail: this.extractErrorMessage(error)
          });
        }
      });
  }

  close(refresh = false): void {
    this.ref.close(refresh);
  }

  copy(value: string, label: string): void {
    navigator.clipboard.writeText(value).then(() => {
      this.messageService.add({ severity: 'success', summary: 'Copiado', detail: `${label} copiado.` });
    });
  }

  private generateTemporaryPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const values = new Uint32Array(8);
    crypto.getRandomValues(values);
    return `${Array.from(values, (value) => chars[value % chars.length]).join('')}!`;
  }

  private extractErrorMessage(error: unknown): string {
    const response = error as { error?: { mensaje?: string; message?: string } };
    return response.error?.mensaje || response.error?.message || 'Verifica los datos e inténtalo nuevamente.';
  }
}

export function abrirModalCrearUsuario(dialogService: DialogService): DynamicDialogRef<ModalCrearUsuarioComponent> | null {
  return dialogService.open(ModalCrearUsuarioComponent, {
    header: 'Agregar usuario',
    width: '680px',
    modal: true,
    breakpoints: { '960px': '75vw', '640px': '92vw' },
    styleClass: 'premium-dialog user-create-dialog',
    contentStyle: { padding: '0' }
  });
}