import {
  Component, OnInit, inject, signal, computed
} from '@angular/core';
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
  private readonly convenioService = inject(ConvenioService);
  private readonly entidadService = inject(EntidadService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly fb = inject(FormBuilder);

  readonly convenios = signal<ConvenioResumen[]>([]);
  readonly stats = signal<ConvenioStats>({ totalActivos: 0, totalVigentes: 0, totalPorRenovar: 0, totalCuposDisponibles: 0 });
  readonly loading = signal(true);
  readonly loadingDetalle = signal(false);
  readonly guardando = signal(false);
  readonly esEdicion = signal(false);
  readonly idConvenioEditar = signal<string | null>(null);

  // Entidades para el dropdown y contexto
  readonly entidadesReceptoras = signal<Entidad[]>([]);
  readonly entidadEduPropia = signal<Entidad | null>(null);
  archivoSeleccionado: File | null = null;

  // Filtro activo (null = todos)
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

  showModalRegistrar = false;
  showModalDetalle = false;

  readonly convenioDetalle = signal<ConvenioDetalle | null>(null);
  readonly EstadoConvenio = EstadoConvenio; // para usar en el template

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
    this.entidadService.getByTipoNot('EDUCATIVA').subscribe({
      next: (data) => {
        this.entidadesReceptoras.set(data ?? []);
      },
      error: (err) => console.error('Error al cargar entidades receptoras:', err)
    });

    this.usuarioService.getUsuario('me').subscribe({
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

    this.form.get('tipoAlianza')?.valueChanges.subscribe(tipo => {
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
    this.convenioService.getResumen().subscribe({
      next: (data) => {
        this.convenios.set(data ?? []);
        this.stats.set(calcularStats(data ?? []));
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
    this.showModalDetalle = true;
    this.loadingDetalle.set(true);
    this.convenioService.getDetalle(c.id, c.idEntEdu, c.idEntSs).subscribe({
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
    this.archivoSeleccionado = null;
    this.showModalRegistrar = true;
  }

  abrirModalEditar(c: ConvenioResumen): void {
    this.esEdicion.set(true);
    this.idConvenioEditar.set(c.id);
    this.archivoSeleccionado = null;
    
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

    this.convenioService.getDetalle(c.id, c.idEntEdu, c.idEntSs).subscribe({
      next: (d) => {
        this.form.patchValue({
          responsable: d.responsable,
          correoResponsable: d.correoResponsable,
          telefonoResponsable: d.telefonoResponsable
        });
      }
    });

    this.showModalRegistrar = true;
  }

  onFileSelect(event: any): void {
    this.archivoSeleccionado = event.files[0];
  }

  registrar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.guardando.set(true);
    const formVal = this.form.value;
    const tipoAlianza = formVal.tipoAlianza;
    let contrato = formVal.contrato;

    if (tipoAlianza === 'CONVENIO' && (!contrato || !contrato.trim())) {
      const token = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
      contrato = `CONV-${formVal.tipoConvenio || 'ESCRITO'}-${String(token).padStart(6, '0')}`;
    }

    const dto: ConvenioRequest = {
      ...formVal,
      contrato
    };

    const request = this.esEdicion() && this.idConvenioEditar()
      ? this.convenioService.actualizar(this.idConvenioEditar()!, dto.idEntEdu, dto.idEntSs, dto)
      : this.convenioService.registrar(dto, (tipoAlianza === 'CONTRATO' ? this.archivoSeleccionado : undefined) || undefined);

    request.subscribe({
      next: () => {
        this.guardando.set(false);
        this.showModalRegistrar = false;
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
        this.convenioService.eliminar(c.id, c.idEntEdu, c.idEntSs).subscribe({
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

  estadoLabel(e: EstadoConvenio): string {
    const map: Record<EstadoConvenio, string> = {
      [EstadoConvenio.ACTIVO]: 'Activo',
      [EstadoConvenio.POR_RENOVAR]: 'Por renovar',
      [EstadoConvenio.VENCIDO]: 'Vencido'
    };
    return map[e];
  }

  estadoClasses(e: EstadoConvenio): string {
    const map: Record<EstadoConvenio, string> = {
      [EstadoConvenio.ACTIVO]: 'badge-activo',
      [EstadoConvenio.POR_RENOVAR]: 'badge-renovar',
      [EstadoConvenio.VENCIDO]: 'badge-vencido'
    };
    return map[e];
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

  trackById(_: number, c: ConvenioResumen) { return c.id; }
}
