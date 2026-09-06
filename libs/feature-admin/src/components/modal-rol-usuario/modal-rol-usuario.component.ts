import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DynamicDialogConfig, DynamicDialogRef } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { AdminService } from '../../services/admin.service';
import { MessageService } from 'primeng/api';
import { CheckboxModule } from 'primeng/checkbox';

@Component({
  selector: 'app-modal-rol-usuario',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, CheckboxModule],
  templateUrl: './modal-rol-usuario.component.html'
})
export class ModalRolUsuarioComponent implements OnInit {
  private readonly config = inject(DynamicDialogConfig);
  private readonly ref = inject(DynamicDialogRef);
  private readonly adminService = inject(AdminService);
  private readonly messageService = inject(MessageService);

  user = this.config.data.usuario;
  selectedRoles: string[] = [];
  saving = false;

  readonly rolesConfig = [
    { 
      label: 'Administrador', 
      value: 'Admin', 
      icon: 'pi pi-shield', 
      desc: 'Acceso total al sistema y gestión de usuarios.',
      color: 'bg-rose-500'
    },
    { 
      label: 'Coordinador', 
      value: 'Coordinador', 
      icon: 'pi pi-verified', 
      desc: 'Gestión de convenios, proyectos y seguimiento.',
      color: 'bg-indigo-500'
    },
    { 
      label: 'Entidad', 
      value: 'Entidad', 
      icon: 'pi pi-building', 
      desc: 'Publicación de plazas y validación de horas.',
      color: 'bg-amber-500'
    },
    { 
      label: 'Estudiante', 
      value: 'Estudiante', 
      icon: 'pi pi-user', 
      desc: 'Postulaciones y registro de actividades.',
      color: 'bg-emerald-500'
    }
  ];

  ngOnInit() {
    this.selectedRoles = [...this.user.roles];
  }

  toggleRole(roleValue: string) {
    const isCurrentlySelected = this.selectedRoles.includes(roleValue);

    if (isCurrentlySelected) {
      this.selectedRoles = this.selectedRoles.filter(r => r !== roleValue);
    } else {
      if (roleValue === 'Estudiante') {
        this.selectedRoles = ['Estudiante'];
      } else {
        this.selectedRoles = [...this.selectedRoles.filter(r => r !== 'Estudiante'), roleValue];
      }
    }
  }

  isRoleSelected(roleValue: string): boolean {
    return this.selectedRoles.includes(roleValue);
  }

  save() {
    if (this.selectedRoles.length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Debe seleccionar al menos un rol' });
      return;
    }
    this.saving = true;
    this.adminService.updateRoles(this.user.id, this.selectedRoles).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Atribuciones actualizadas correctamente' });
        this.ref.close(true);
      },
      error: (err) => {
        const errorMsg = err.error?.mensaje || err.error?.message || 'Error en la sincronización';
        this.messageService.add({ severity: 'error', summary: 'Error', detail: errorMsg });
        this.saving = false;
      }
    });
  }

  cancel() {
    this.ref.close(false);
  }
}
