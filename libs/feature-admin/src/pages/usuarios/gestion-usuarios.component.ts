import { Component, inject, computed, DestroyRef, ChangeDetectionStrategy, signal } from '@angular/core';
import { takeUntilDestroyed, rxResource } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { tap } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { MessageService, ConfirmationService } from 'primeng/api';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { AdminService, UsuarioRole } from '../../services/admin.service';
import { abrirModalRolUsuario } from '../../components/modal-rol-usuario/modal-rol-usuario.component';
import { abrirModalCrearUsuario } from '../../components/modal-crear-usuario/modal-crear-usuario.component';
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
    TooltipModule,
    ConfirmDialogModule
  ],
  providers: [DialogService, ConfirmationService],
  templateUrl: './gestion-usuarios.component.html',
})
export class GestionUsuariosComponent {
  private readonly adminService = inject(AdminService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly dialogService = inject(DialogService);
  private readonly destroyRef = inject(DestroyRef);
  private ref: DynamicDialogRef | undefined;

  readonly ultimaActualizacion = signal<Date | null>(new Date());

  readonly usersResource = rxResource({
    stream: () => this.adminService.getAllUsersWithRoles().pipe(
      tap(() => this.ultimaActualizacion.set(new Date()))
    ),
  });

  readonly usuarios = computed(() => this.usersResource.value() ?? []);
  readonly isLoading = this.usersResource.isLoading;

  readonly getRoleSeverity = getRoleSeverity;
  readonly esDesactivado = (usuario: UsuarioRole): boolean => usuario.activo === false;

  editUserRoles(usuario: UsuarioRole) {
    this.ref = abrirModalRolUsuario(this.dialogService, usuario) ?? undefined;

    this.ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((refresh: boolean) => {
      if (refresh) this.usersResource.reload();
    });
  }

  addUser(): void {
    this.ref = abrirModalCrearUsuario(this.dialogService) ?? undefined;

    this.ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((refresh: boolean) => {
      if (refresh) this.usersResource.reload();
    });
  }

  confirmRevoke(usuario: UsuarioRole): void {
    this.confirmationService.confirm({
      message: `¿Confirma que desea revocar el acceso de ${usuario.nombres} ${usuario.apellidos}? Esta acción no se puede deshacer.`,
      header: 'Confirmar revocación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, revocar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger p-button-text',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',
      accept: () => this.ejecutarRevocacion(usuario),
    });
  }

  private ejecutarRevocacion(usuario: UsuarioRole): void {
    this.adminService.revokeAccess(usuario.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Acceso Revocado', detail: 'El usuario ha sido desactivado' });
          this.usersResource.reload();
        },
        error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo revocar el acceso' }),
      });
  }
}