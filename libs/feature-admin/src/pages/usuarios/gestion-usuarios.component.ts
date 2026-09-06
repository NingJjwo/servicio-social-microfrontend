import { Component, inject, OnInit, signal, ChangeDetectorRef } from '@angular/core';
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

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    TagModule,
    TooltipModule
  ],
  providers: [DialogService],
  templateUrl: './gestion-usuarios.component.html'
})
export class GestionUsuariosComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly messageService = inject(MessageService);
  private readonly dialogService = inject(DialogService);
  private readonly cdr = inject(ChangeDetectorRef);
  private ref: DynamicDialogRef | undefined | null;

  readonly usuarios = signal<UsuarioRole[]>([]);
  readonly isLoading = signal(false);

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.isLoading.set(true);
    this.adminService.getAllUsersWithRoles().subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res : (res?.data || []);
        this.usuarios.set(data);
        this.isLoading.set(false);
        this.cdr.detectChanges();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los usuarios' });
        this.isLoading.set(false);
      }
    });
  }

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
      if (refresh) this.loadUsers();
    });
  }

  confirmRevoke(usuario: UsuarioRole) {
    this.adminService.revokeAccess(usuario.id).subscribe({
      next: () => this.messageService.add({ severity: 'success', summary: 'Acceso Revocado', detail: 'El usuario ha sido desactivado' }),
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo revocar el acceso' })
    });
  }

  getRoleSeverity(role: string): "info" | "success" | "warn" | "danger" | "secondary" | "contrast" {
    switch (role.toLowerCase()) {
      case 'admin': return 'danger';
      case 'coordinador': return 'info';
      case 'estudiante': return 'success';
      case 'entidad': return 'warn';
      default: return 'secondary';
    }
  }
}
