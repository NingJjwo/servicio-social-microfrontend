import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef, DialogService } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';
import { AdminService, UsuarioRole } from '../../services/admin.service';
import { ROLES_CONFIG } from '../../utils/usuarios.utils';

@Component({
  selector: 'app-modal-rol-usuario',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, CheckboxModule],
  templateUrl: './modal-rol-usuario.component.html'
})
export class ModalRolUsuarioComponent {

  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly adminService = inject(AdminService);
  private readonly messageService = inject(MessageService);

  readonly user = this.config.data.usuario;
  readonly selectedRoles = signal<string[]>([...this.user.roles]);
  readonly saving = signal<boolean>(false);

  readonly rolesConfig = ROLES_CONFIG;

  toggleRole(roleValue: string) {
    const current = this.selectedRoles();
    const isCurrentlySelected = current.includes(roleValue);

    if (isCurrentlySelected) {
      this.selectedRoles.set(current.filter(r => r !== roleValue));
    } else {
      this.selectedRoles.set(calcularNuevaSeleccion(roleValue, current));
    }
  }

  isRoleSelected(roleValue: string): boolean {
    return this.selectedRoles().includes(roleValue);
  }

  async save() {
    if (!this.validarSeleccion()) {
      this.saving.set(false);
      return;
    }

    this.saving.set(true);
    try {
      await this.ejecutarActualizacion();
      this.manejarExito();
    } catch (err) {
      this.manejarError(err);
    } finally {
      this.saving.set(false);
    }
  }

  private async ejecutarActualizacion(): Promise<void> {
    await firstValueFrom(this.adminService.updateRoles(this.user.id, this.selectedRoles()));
  }

  private manejarExito(): void {
    this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Atribuciones actualizadas correctamente' });
    this.ref.close(true);
  }

  private manejarError(err: unknown): void {
    this.messageService.add({ severity: 'error', summary: 'Error', detail: this.extraerMensajeError(err) });
  }

  cancel() {
    this.ref.close(false);
  }

  private validarSeleccion(): boolean {
    if (!this.selectedRoles().length) {
      this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Debe seleccionar al menos un rol' });
      return false;
    }
    return true;
  }

  private extraerMensajeError(err: unknown): string {
    const e = err as { error?: { mensaje?: string; message?: string }; message?: string };
    return e.error?.mensaje || e.error?.message || e.message || 'Error en la sincronización';
  }
}

export const ROL_ESTUDIANTE = 'Estudiante' as const;

export function calcularNuevaSeleccion(nuevoRol: string, rolesActuales: string[]): string[] {
  if (nuevoRol === ROL_ESTUDIANTE) {
    return [ROL_ESTUDIANTE];
  }
  return [...rolesActuales.filter(role => role !== ROL_ESTUDIANTE), nuevoRol];
}

export function abrirModalRolUsuario(dialogService: DialogService, usuario: UsuarioRole): DynamicDialogRef<ModalRolUsuarioComponent> | null {
  return dialogService.open(ModalRolUsuarioComponent, {
    header: 'Configuración de Atribuciones',
    width: '600px',
    data: { usuario },
    modal: true,
    breakpoints: { '960px': '75vw', '640px': '90vw' },
    styleClass: 'premium-dialog',
  });
}