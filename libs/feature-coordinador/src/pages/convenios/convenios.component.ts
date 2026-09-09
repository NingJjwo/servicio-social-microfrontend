import {
  Component, DestroyRef, OnInit, inject, signal, computed
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConvenioService } from '../../services/convenio.service';
import { calcularStats } from '../../utils/convenio-stats.utils';

import { UsuarioService } from '@services/usuarios/usuario.service';

import {
  ConvenioResumen, ConvenioDetalle, ConvenioRequest,
  ConvenioStats, EstadoConvenio
} from '../../models/convenio.model';
import { SelectModule } from 'primeng/select';
import { FileUploadModule } from 'primeng/fileupload';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { EntidadService } from '@services/entidades/entidad.service';
import { Entidad } from '@models/entidades/entidad.model';

const ESTADO_LABELS: Record<EstadoConvenio, string> = {
  [EstadoConvenio.ACTIVO]: 'Activo',
  [EstadoConvenio.POR_RENOVAR]: 'Por renovar',
  [EstadoConvenio.VENCIDO]: 'Vencido'
};

const ESTADO_CLASSES: Record<EstadoConvenio, string> = {
  [EstadoConvenio.ACTIVO]: 'badge-activo',
  [EstadoConvenio.POR_RENOVAR]: 'badge-renovar',
  [EstadoConvenio.VENCIDO]: 'badge-vencido'
};

function estadoLabel(e: EstadoConvenio): string {
  return ESTADO_LABELS[e];
}

function estadoClasses(e: EstadoConvenio): string {
  return ESTADO_CLASSES[e];
}

function esConvenio(tipoAlianza: unknown): boolean {
  return tipoAlianza === 'CONVENIO';
}

function generarCodigoConvenio(tipoConvenio: string | undefined): string {
  const token = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return `CONV-${tipoConvenio || 'ESCRITO'}-${String(token).padStart(6, '0')}`;
}

type FileSelectEvent = { files: File[] };

@Component({
  selector: 'app-convenios',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    ButtonModule, DialogModule, ToastModule,
    SkeletonModule, TooltipModule, TagModule,
    SelectModule, FileUploadModule, ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './convenios.component.html',
  styleUrl: './convenios.component.scss'
})
export class ConveniosComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly convenioService = inject(ConvenioService);
  private readonly entidadService = inject(EntidadService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly fb = inject(FormBuilder);

  readonly convenios = signal<ConvenioResumen[]>([]);
  readonly stats = computed<ConvenioStats>(() => calcularStats(this.convenios()));
  readonly loading = signal(true);
  readonly loadingDetalle = signal(false);
  readonly guardando = signal(false);
  readonly esEdicion = signal(false);
  readonly idConvenioEditar = signal<string | null>(null);

  readonly entidadesReceptoras = signal<Entidad[]>([]);
  readonly entidadEduPropia = signal<Entidad | null>(null);
  readonly archivoSeleccionado = signal<File | null>(null);

  readonly filtroEstado = signal<EstadoConvenio | null>(null);
  readonly busqueda = signal('');

  readonly conveniosFiltrados = computed(() => {
    const estado = this.filtroEstado();
    const texto = this.busqueda()?.toLowerCase() || '';

    return this.convenios().filter(c => {
      if (!c) return false;
      const matchEstado = !estado || c.estadoConvenio === estado;
      const matchTexto = !texto
        || (c.nombreEntidadSs?.toLowerCase().includes(texto) ?? false)
        || (c.contrato?.toLowerCase().includes(texto) ?? false)
        || (c.municipioEntidadSs?.toLowerCase().includes(texto) ?? false);
      return matchEstado && matchTexto;
    });
  });

  readonly showModalRegistrar = signal(false);
  readonly showModalDetalle = signal(false);

  readonly convenioDetalle = signal<ConvenioDetalle | null>(null);
  readonly EstadoConvenio = EstadoConvenio;
  readonly estadoLabel = estadoLabel;
  readonly estadoClasses = estadoClasses;

  readonly opcionesTipoAlianza = [
    { label: 'Convenio', value: 'CONVENIO' },
    { label: 'Contrato', value: 'CONTRATO' }
  ];

  readonly opcionesTipoConvenio = [
    { label: 'Escrito', value: 'ESCRITO' },
    { label: 'Verbal', value: 'VERBAL' }
  ];

  form!: FormGroup;

  ngOnInit(): void {
    this.inicializarForm();
    this.cargarConvenios();
    this.cargarDatosContexto();
  }

  private cargarDatosContexto(): void {
    this.entidadService.getByTipoNot('EDUCATIVA').pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.entidadesReceptoras.set(data ?? []);
      },
      error: (err) => console.error('Error al cargar entidades receptoras:', err)
    });

    this.usuarioService.getUsuario('me').pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (user) => {
        if (user.entidadEducativa) {
          this.entidadEduPropia.set({ id: user.entidadEducativa, nombre: user.nombreEntidadEdu ?? '' } as Entidad);
          this.form.patchValue({ idEntEdu: user.entidadEducativa });
        }
      },
      error: () => console.error('Error al cargar perfil del coordinador')
    });
  }

  private inicializarForm(): void {
    this.form = this.fb.group({
      tipoAlianza: ['CONVENIO', Validators.required],
      tipoConvenio: ['ESCRITO'],
      justificacion: [''],
      idEntEdu: ['', Validators.required],
      idEntSs: ['', Validators.required],
      contrato: [''],
      fechaInicio: ['', Validators.required],
      fechaFin: ['', Validators.required],
      urlDocumento: [''],
      responsable: [''],
      correoResponsable: ['', Validators.email],
      telefonoResponsable: ['']
    });

    this.form.get('tipoAlianza')?.valueChanges.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(tipo => {
      const contratoCtrl = this.form.get('contrato');
      if (tipo === 'CONTRATO') {
        contratoCtrl?.setValidators([Validators.required]);
      } else {
        contratoCtrl?.clearValidators();
      }
      contratoCtrl?.updateValueAndValidity();
    });
  }

  cargarConvenios(): void {
    this.loading.set(true);
    this.convenioService.getResumen().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => {
        this.convenios.set(data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error al cargar convenios:', err);
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los convenios' });
      }
    });
  }

  abrirDetalle(c: ConvenioResumen): void {
    this.showModalDetalle.set(true);
    this.loadingDetalle.set(true);
    this.convenioService.getDetalle(c.id, c.idEntEdu, c.idEntSs).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (d) => { this.convenioDetalle.set(d); this.loadingDetalle.set(false); },
      error: () => {
        this.loadingDetalle.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el detalle' });
      }
    });
  }

  abrirModalRegistrar(): void {
    this.esEdicion.set(false);
    this.idConvenioEditar.set(null);
    this.form.reset({
      tipoAlianza: 'CONVENIO',
      tipoConvenio: 'ESCRITO',
      justificacion: ''
    });
    if (this.entidadEduPropia()) {
      this.form.patchValue({ idEntEdu: this.entidadEduPropia()?.id });
    }
    this.archivoSeleccionado.set(null);
    this.showModalRegistrar.set(true);
  }

  abrirModalEditar(c: ConvenioResumen): void {
    this.esEdicion.set(true);
    this.idConvenioEditar.set(c.id);
    this.archivoSeleccionado.set(null);

    const esContrato = c.contrato && !c.contrato.startsWith('CONV-');
    this.form.patchValue({
      tipoAlianza: esContrato ? 'CONTRATO' : 'CONVENIO',
      tipoConvenio: 'ESCRITO',
      idEntEdu: c.idEntEdu,
      idEntSs: c.idEntSs,
      contrato: c.contrato,
      fechaInicio: c.fechaInicio,
      fechaFin: c.fechaFin,
    });

    this.convenioService.getDetalle(c.id, c.idEntEdu, c.idEntSs).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (d) => {
        this.form.patchValue({
          responsable: d.responsable,
          correoResponsable: d.correoResponsable,
          telefonoResponsable: d.telefonoResponsable
        });
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar el detalle para editar' })
    });

    this.showModalRegistrar.set(true);
  }

  onFileSelect(event: FileSelectEvent): void {
    this.archivoSeleccionado.set(event.files[0]);
  }

  registrar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.guardando.set(true);
    const formVal = this.form.value;
    const tipoAlianza = formVal.tipoAlianza;

    const contrato = esConvenio(tipoAlianza) && (!formVal.contrato || !formVal.contrato.trim())
      ? generarCodigoConvenio(formVal.tipoConvenio)
      : formVal.contrato;

    const dto: ConvenioRequest = {
      ...formVal,
      contrato
    };

    const request = this.esEdicion() && this.idConvenioEditar()
      ? this.convenioService.actualizar(this.idConvenioEditar()!, dto.idEntEdu, dto.idEntSs, dto)
      : this.convenioService.registrar(dto, (tipoAlianza === 'CONTRATO' ? this.archivoSeleccionado() : undefined) || undefined);

    request.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.guardando.set(false);
        this.showModalRegistrar.set(false);
        this.messageService.add({
          severity: 'success',
          summary: '¡Listo!',
          detail: this.esEdicion() ? 'Convenio actualizado exitosamente' : 'Convenio registrado exitosamente'
        });
        this.cargarConvenios();
      },
      error: (err) => {
        this.guardando.set(false);
        if (err.status === 409) {
          this.messageService.add({
            severity: 'warn',
            summary: 'Convenio duplicado',
            detail: 'Ya existe un convenio vigente con esta entidad. Por favor, edítalo o elíminalo si deseas crear uno nuevo.'
          });
        } else {
          const msg = err?.error?.mensaje ?? 'Error al procesar la solicitud';
          this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
        }
      }
    });
  }

  eliminar(c: ConvenioResumen, event: Event): void {
    event.stopPropagation();

    this.confirmationService.confirm({
      message: `¿Estás seguro de eliminar el convenio con <b>${c.nombreEntidadSs}</b>? Esta acción no se puede deshacer.`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger p-button-text',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',
      accept: () => {
        this.convenioService.eliminar(c.id, c.idEntEdu, c.idEntSs).pipe(
          takeUntilDestroyed(this.destroyRef)
        ).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Eliminado', detail: `Convenio ${c.contrato} eliminado` });
            this.cargarConvenios();
          },
          error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el convenio' })
        });
      }
    });
  }

  setFiltro(estado: EstadoConvenio | null): void {
    this.filtroEstado.set(estado);
  }

  formatFecha(f: string): string {
    if (!f) return '—';
    return new Date(f + 'T00:00:00').toLocaleDateString('es-CO', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  }

  anioConvenio(fechaFin: string): string {
    if (!fechaFin) return '';
    return 'Convenio ' + new Date(fechaFin + 'T00:00:00').getFullYear();
  }
}