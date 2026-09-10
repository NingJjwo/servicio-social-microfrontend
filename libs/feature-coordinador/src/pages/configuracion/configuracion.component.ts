import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { GradoService } from '../../services/grado.service';
import { CatalogService } from '@services/catalogo/catalog.service';
import { AuthService } from 'shared-auth';
import { Usuario } from '@models/usuarios/usuario.model';
import { Grado } from '../../models/grado.model';
import { Entidad } from 'shared-auth';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { MessageService, ConfirmationService } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';
import { SelectModule } from 'primeng/select';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    ButtonModule,
    TableModule,
    DialogModule,
    ToastModule,
    TooltipModule,
    SelectModule,
    FormsModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './configuracion.component.html',
  styleUrl: './configuracion.component.scss'
})
export class ConfiguracionComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly gradoService = inject(GradoService);
  private readonly catalogService = inject(CatalogService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly usuario = signal<Usuario | null>(null);
  readonly grados = signal<Grado[]>([]);
  readonly instituciones = signal<Entidad[]>([]);
  readonly selectedInstId = signal<string | null>(null);
  readonly loading = signal(false);
  readonly loadingInst = signal(false);
  readonly savingProfile = signal(false);
  readonly gradoDialog = signal(false);
  readonly selectedGrado = signal<Grado | null>(null);

  readonly nombreInstitucion = computed(() => {
    const usr = this.usuario();
    if (!usr || !usr.entidadEducativa) return null;

    const inst = this.instituciones().find(i => i.id === usr.entidadEducativa);
    return inst ? inst.nombre : usr.entidadEducativa;
  });

  gradoForm!: FormGroup;
  profileForm!: FormGroup;

  ngOnInit() {
    this.initForms();
    this.loadData();
  }

  private initForms() {
    this.profileForm = this.fb.group({
      nombres: ['', [Validators.required]],
      apellidos: ['', [Validators.required]],
      correo: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required]],
      direccion: ['', [Validators.required]]
    });

    this.gradoForm = this.fb.group({
      nombre: ['', [Validators.required]]
    });
  }

  private getSsId(): string | null {
    return this.authService.currentUser()?.['ss-id'] ?? null;
  }

  private loadData() {
    const ssId = this.getSsId();

    if (ssId) {
      this.loading.set(true);
      this.usuarioService.getUsuario(ssId).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (usr) => {
          this.usuario.set(usr);
          this.profileForm.patchValue(usr);
          this.loading.set(false);
          if (usr.entidadEducativa) {
            this.loadGrados();
          }
        },
        error: () => this.loading.set(false)
      });
    }

    this.loadInstituciones();
  }

  loadInstituciones() {
    this.loadingInst.set(true);
    this.catalogService.getEntidades().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.instituciones.set(data.filter(e => e.tipo === 'EDUCATIVA'));
        this.loadingInst.set(false);
      },
      error: () => this.loadingInst.set(false)
    });
  }

  linkInstitution() {
    const id = this.selectedInstId();
    if (!id) return;

    const ssId = this.getSsId();
    if (!ssId) return;

    this.loading.set(true);
    this.usuarioService.updateUsuario(ssId, {
      entidadEducativa: id
    }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (usr) => {
        this.usuario.set(usr);
        this.selectedInstId.set(null);
        this.loadGrados();
        this.messageService.add({ severity: 'success', summary: 'Vinculado', detail: 'Institución vinculada correctamente' });
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo vincular la institución' });
      }
    });
  }

  loadGrados() {
    this.gradoService.getGrados().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => this.grados.set(data),
      error: (err) => console.error('Error loading grados', err)
    });
  }

  updateProfile() {
    if (this.profileForm.invalid) return;

    const ssId = this.getSsId();

    if (ssId) {
      this.savingProfile.set(true);
      this.usuarioService.updateUsuario(ssId, this.profileForm.value).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (usr) => {
          this.usuario.set(usr);
          this.savingProfile.set(false);
          this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Perfil actualizado correctamente' });
        },
        error: () => {
          this.savingProfile.set(false);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el perfil' });
        }
      });
    }
  }

  openNewGrado() {
    this.selectedGrado.set(null);
    this.gradoForm.reset();
    this.gradoDialog.set(true);
  }

  editGrado(grado: Grado) {
    this.selectedGrado.set(grado);
    this.gradoForm.patchValue(grado);
    this.gradoDialog.set(true);
  }

  deleteGrado(grado: Grado) {
    if (!grado.id) return;
    this.confirmationService.confirm({
      message: `¿Estás seguro de eliminar el grado <strong>${grado.nombre}</strong>? Esta acción no se puede deshacer.`,
      header: 'Confirmar Eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.ejecutarEliminacionGrado(grado),
    });
  }

  private ejecutarEliminacionGrado(grado: Grado) {
    this.gradoService.deleteGrado(grado.id!).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.loadGrados();
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Grado eliminado' });
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el grado' })
    });
  }

  saveGrado() {
    if (this.gradoForm.invalid) return;

    const grad = this.selectedGrado();
    const req = grad?.id
      ? this.gradoService.updateGrado(grad.id, this.gradoForm.value)
      : this.gradoService.createGrado(this.gradoForm.value);

    req.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.loadGrados();
        this.gradoDialog.set(false);
        this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Grado guardado' });
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Error al guardar grado' })
    });
  }
}