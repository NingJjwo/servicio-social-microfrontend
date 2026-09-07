import { Component, inject, computed, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed, rxResource } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { TooltipModule } from 'primeng/tooltip';
import { AdminService, UsuarioRole } from '../../services/admin.service';
import { ModalRolUsuarioComponent } from '../../components/modal-rol-usuario/modal-rol-usuario.component';
import { getRoleSeverity } from '../../utils/usuarios.utils';

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    TagModule,
    TooltipModule
  ],
  providers: [DialogService],
  templateUrl: './gestion-usuarios.component.html',
})
export class GestionUsuariosComponent {
  private readonly adminService = inject(AdminService);
  private readonly messageService = inject(MessageService);
  private readonly dialogService = inject(DialogService);
  private readonly destroyRef = inject(DestroyRef);
  private ref: DynamicDialogRef | undefined | null;

  readonly usersResource = rxResource({
    stream: () => this.adminService.getAllUsersWithRoles(),
  });

  readonly usuarios = computed(() => this.usersResource.value() ?? []);
  readonly isLoading = this.usersResource.isLoading;

  readonly getRoleSeverity = getRoleSeverity;

  editUserRoles(usuario: UsuarioRole) {
    this.ref = this.dialogService.open(ModalRolUsuarioComponent, {
      header: 'Configuración de Atribuciones',
      width: '600px',
      data: { usuario },
      modal: true,
      breakpoints: { '960px': '75vw', '640px': '90vw' },
      styleClass: 'premium-dialog'
    });

    this.ref?.onClose.subscribe((refresh: boolean) => {
      if (refresh) this.usersResource.reload();
    });
  }

  confirmRevoke(usuario: UsuarioRole) {
    this.adminService.revokeAccess(usuario.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.messageService.add({ severity: 'success', summary: 'Acceso Revocado', detail: 'El usuario ha sido desactivado' }),
        error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo revocar el acceso' }),
      });
  }
}