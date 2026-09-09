import { Component, signal, computed, OnInit, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DecimalPipe } from '@angular/common';
import { NavbarEstudianteComponent } from '../../components/navbar-estudiante/navbar-estudiante.component';
import { AuthService, JwtPayload } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { PostulacionService } from '@services/postulaciones/postulacion.service';
import { CertificadoService } from '@services/certificados/certificado.service';
import { ActividadEstudianteService } from '@services/actividades/actividad-estudiante.service';
import { ActividadService } from '@services/actividades/actividad.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { Postulacion } from '@models/postulaciones/postulacion.model';
import { CertificadoEstado } from '@models/certificados/certificado.model';
import { ActividadEstudiante } from '@models/actividades/actividad-estudiante.model';
import { Actividad as ActividadModel } from '@models/actividades/actividad.model';
import { PrivacyService } from '@services/privacidad/privacy.service';
import { PrivacyModalComponent } from '@shared/components/privacy-modal/privacy-modal.component';
import { ModalRegistroActividadComponent } from '../../components/modal-registro-actividad/modal-registro-actividad.component';
import { ModalEvaluacionComponent } from '@shared/components/modal-evaluacion/modal-evaluacion.component';
import { ChatWidgetComponent } from '@shared/components/chat-widget/chat-widget.component';
import { EvaluacionService } from '@services/evaluaciones/evaluacion.service';
import { AnuncioService } from '@services/anuncios/anuncio.service';
import { AnuncioResponse } from '@models/anuncios/anuncio.model';


import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { TableModule } from 'primeng/table';
import { PaginatorModule } from 'primeng/paginator';
import { TooltipModule } from 'primeng/tooltip';
import { AvatarModule } from 'primeng/avatar';
import { DividerModule } from 'primeng/divider';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface Etapa {
  numero: number;
  titulo: string;
  subtitulo: string;
  estado: 'completada' | 'activa' | 'pendiente';
}

export interface Notificacion {
  icono: string;
  texto: string;
  detalle: string;
  activa: boolean;
}

export interface Actividad {
  semana: string;
  fecha: string;
  actividad: string;
  horas: number;
  estado: 'Aprobado' | 'Pendiente' | 'Rechazado';
}

export interface StatProgreso {
  icon: string;
  value: string;
  label: string;
}

@Component({
  selector: 'app-dashboard-estudiante',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    ProgressBarModule,
    TagModule,
    BadgeModule,
    TableModule,
    PaginatorModule,
    TooltipModule,
    AvatarModule,
    DividerModule,
    ToastModule,
    DynamicDialogModule,
    ConfirmDialogModule,
    PrivacyModalComponent,
    NavbarEstudianteComponent,
    ChatWidgetComponent
  ],
  providers: [DialogService, MessageService, ConfirmationService],
  templateUrl: './dashboard-estudiante.component.html',
  styleUrl: './dashboard-estudiante.component.scss',
})
export class DashboardEstudianteComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly certificadoService = inject(CertificadoService);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly actividadService = inject(ActividadService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);
  private readonly privacyService = inject(PrivacyService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly anuncioService = inject(AnuncioService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);


  readonly usuario = signal<Usuario | null>(null);
  readonly necesitaAceptarPrivacidad = signal(false);
  readonly certificadoEstado = signal<CertificadoEstado | null>(null);
  readonly misActividades = signal<ActividadEstudiante[]>([]);
  readonly actividadesOferta = signal<ActividadModel[]>([]);
  readonly yaEvaluado = signal(false);
  readonly anuncios = signal<AnuncioResponse[]>([]);


  readonly postulacionAceptada = computed(() =>
    this.postulaciones().find((p) => p.estado == true || String(p.estado) === 'true')
  );

  readonly postulacionFinalizada = computed(() => 
    this.postulaciones().find((p) => (p.estado == false || String(p.estado) === 'false') && !p.rechazado && p.fechaAceptado)
  );



  readonly nombreCompleto = computed(() => {
    const usr = this.usuario();
    return usr ? `${usr.nombres} ${usr.apellidos}` : 'Cargando...';
  });

  readonly iniciales = computed(() => {
    const usr = this.usuario();
    if (!usr) return '';
    return `${usr.nombres.charAt(0)}${usr.apellidos.charAt(0)}`.toUpperCase();
  });
  readonly horasCompletadas = computed(() => this.certificadoEstado()?.horasValidadas ?? 0);
  readonly horasTotales = computed(() => this.certificadoEstado()?.horasRequeridas ?? 80);
  readonly porcentajeCompletado = computed(() => this.certificadoEstado()?.porcentaje ?? 0);

  readonly porcentajePendiente = computed(() => {
    const total = this.horasTotales();
    if (total === 0) return 0;
    const pendingHours = this.misActividades()
      .filter(act => !act.asistencia)
      .reduce((acc, act) => acc + (act.valorHoras ?? 0), 0);
    return (pendingHours / total) * 100;
  });

  readonly progresoRealPorcentaje = computed(() => {
    const total = this.horasTotales();
    if (total === 0) return 0;
    return (this.horasCompletadas() / total) * 100;
  });

  readonly postulaciones = signal<Postulacion[]>([]);

  readonly etapaActual = computed(() => {
    const ets = this.etapas();
    const indexActiva = ets.findIndex((e) => e.estado === 'activa');
    if (indexActiva !== -1) return indexActiva + 1;
    const indexUltimaCompletada = ets
      .map((e) => e.estado)
      .lastIndexOf('completada');
    if (indexUltimaCompletada !== -1) {
      return Math.min(indexUltimaCompletada + 2, ets.length);
    }
    return 1;
  });
  readonly horasRestantes = computed(() => {
    const total = this.horasTotales();
    const done = this.horasCompletadas();
    return Math.max(0, total - done);
  });
  
  readonly calificacion = signal(4.5);
  
  readonly unreadUrgentAnuncio = computed(() => 
    this.anuncios().find(a => a.urgente && !a.leido)
  );

  readonly notificacionesPendientes = computed(() => 
    this.anuncios().filter(a => !a.leido).length
  );

  readonly progresoPorcentaje = computed(
    () => (this.horasCompletadas() / this.horasTotales()) * 100
  );

  readonly statsProgreso = computed<StatProgreso[]>(() => [
    {
      icon: 'pi pi-chart-pie',
      value: `${this.porcentajeCompletado()}%`,
      label: 'Completado',
    },
    {
      icon: 'pi pi-map',
      value: `${this.etapaActual()}`,
      label: 'Etapa actual',
    },
    { icon: 'pi pi-star-fill', value: `${this.calificacion()}`, label: 'Calificación' },
    {
      icon: 'pi pi-clock',
      value: `${this.horasRestantes()}h`,
      label: 'Horas restantes',
    },
  ]);

  ngOnInit(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];

    if (ssId) {
      this.usuarioService.getUsuario(ssId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (usr: Usuario) => {
          this.usuario.set(usr);
          this.cargarPostulaciones(ssId);
          this.cargarEstadoCertificado();
          this.cargarMisActividades(ssId);
          this.verificarPrivacidad();
          this.cargarAnuncios();
        },
        error: (err: any) => console.error('Error fetching usuario:', err)
      });
    }
  }

  private cargarEstadoCertificado(): void {
    this.certificadoService.getEstado().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (estado) => this.certificadoEstado.set(estado),
      error: (err) => console.error('Error fetching certificado estado:', err)
    });
  }

  descargarCertificado(): void {
    this.certificadoService.descargarCertificado().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Certificado_Cumplimiento_${this.usuario()?.identificacion}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => console.error('Error descargando certificado:', err)
    });
  }

  private cargarPostulaciones(idEstudiante: string): void {
    this.postulacionService.getByEstudiante(idEstudiante).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (postulaciones: Postulacion[]) => {
        this.postulaciones.set(postulaciones);
        
        const postulacionParaEvaluar = postulaciones.find((p) => (p.estado === false || String(p.estado) === 'false') && !p.rechazado && p.fechaAceptado);
        if (postulacionParaEvaluar) {
          this.evaluacionService.getEvaluaciones(postulacionParaEvaluar.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (resp) => {
              const miEval = resp.data.find(e => e.tipoEvaluador === 'ESTUDIANTE');
              this.yaEvaluado.set(!!miEval);
            }
          });
        }

        const aceptada = postulaciones.find((p) => p.estado === true);

        if (aceptada?.idOfertaEntSs) {
          this.actividadService
            .getByIdOferta(aceptada.idOfertaEntSs)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((acts) => {
              this.actividadesOferta.set(acts);
            });
        }
      },
      error: (err: any) => console.error('Error fetching postulaciones:', err)
    });
  }

  private verificarPrivacidad(): void {
    this.privacyService.necesitaReaceptacion().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (necesita) => this.necesitaAceptarPrivacidad.set(necesita),
      error: (err) => console.error('Error verificando privacidad:', err)
    });
  }

  descargarMisDatos(): void {
    const usuario = this.usuario();
    if (!usuario) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No hay datos de usuario disponibles.' });
      return;
    }

    
    this.privacyService.getPoliticaActual().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (politica) => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        const img = new Image();
        img.src = '/full-logo.png';

        img.onload = () => {
          
          doc.addImage(img, 'PNG', 15, 10, 50, 20); 
          
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(16);
          doc.setTextColor(30, 41, 59); 
          doc.text('Reporte de Tratamiento de Datos Personales', 70, 22);
          
          doc.setFontSize(9);
          doc.setTextColor(100);
          doc.text(`Generado el: ${new Date().toLocaleString('es-CO')}`, pageWidth - 70, 15);
          doc.text(`Ley 1581 de 2012 · Habéas Data`, pageWidth - 70, 20);

          doc.setDrawColor(226, 232, 240); 
          doc.line(15, 35, pageWidth - 15, 35);

          
          doc.setFontSize(12);
          doc.setTextColor(30, 41, 59);
          doc.text('1. Información del Titular de los Datos', 15, 45);

          autoTable(doc, {
            startY: 50,
            head: [['Campo', 'Valor']],
            body: [
              ['Identificación', `${usuario.tipoIdentificacion} ${usuario.identificacion}`],
              ['Nombre Completo', `${usuario.nombres} ${usuario.apellidos}`],
              ['Correo Electrónico', usuario.correo],
              ['Teléfono', usuario.telefono || 'No registrado'],
              ['Dirección', usuario.direccion || 'No registrada'],
              ['Entidad Educativa', usuario.nombreEntidadEdu || 'UDENAR'],
              ['Estado de Cuenta', usuario.activo ? 'Activo' : 'Inactivo']
            ],
            theme: 'striped',
            headStyles: { fillColor: [79, 70, 229], textColor: 255 }, 
            styles: { fontSize: 10, cellPadding: 3 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } }
          });

          
          let currentY = (doc as any).lastAutoTable.finalY + 15;
          doc.text('2. Resumen de Actividades de Servicio Social', 15, currentY);
          
          const actividadesData = this.tablaActividades().map(act => [
            act.semana,
            new Date(act.fecha).toLocaleDateString('es-CO'),
            act.actividad,
            `${act.horas}h`,
            act.estado
          ]);

          autoTable(doc, {
            startY: currentY + 5,
            head: [['Semana', 'Fecha', 'Actividad', 'Horas', 'Estado']],
            body: actividadesData.length > 0 ? actividadesData : [['-', '-', 'No hay actividades registradas', '-', '-']],
            theme: 'grid',
            headStyles: { fillColor: [71, 85, 105], textColor: 255 }, 
            styles: { fontSize: 9 }
          });

          
          currentY = (doc as any).lastAutoTable.finalY + 15;
          
          
          if (currentY > 230) {
            doc.addPage();
            currentY = 20;
          }

          doc.setFont('helvetica', 'bold');
          doc.text('3. Política de Privacidad Vigente (Versión ' + politica.version + ')', 15, currentY);
          
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(100);
          
          const splitContent = doc.splitTextToSize(politica.contenido, pageWidth - 30);
          doc.text(splitContent, 15, currentY + 7);

          
          const finalY = (doc as any).lastAutoTable.finalY + (splitContent.length * 4) + 20;
          doc.setFontSize(8);
          doc.setFont('helvetica', 'italic');
          doc.text('Documento generado automáticamente por el sistema de gestión de Servicio Social.', 15, doc.internal.pageSize.height - 10);

          
          doc.save(`Reporte_Tratamiento_Datos_${usuario.identificacion}.pdf`);
          this.messageService.add({ severity: 'success', summary: 'Éxito', detail: 'Reporte PDF generado correctamente.' });
        };

        img.onerror = () => {
          this.messageService.add({ severity: 'warn', summary: 'Error de Logo', detail: 'No se pudo cargar el logo, generando PDF sin imagen.' });
          
        };
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo obtener la política actual.' })
    });
  }

  solicitarRectificacion(): void {
    this.messageService.add({ 
      severity: 'info', 
      summary: 'Solicitud enviada', 
      detail: 'Tu solicitud de rectificación ha sido enviada al DPO.' 
    });
    this.privacyService.solicitarAccion('RECTIFICACION', 'El usuario solicita revisar sus datos para rectificación.').pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  solicitarBaja(): void {
    this.confirmationService.confirm({
      message: '¿Estás seguro de que deseas solicitar la eliminación de tu cuenta? Esta acción no se puede deshacer.',
      header: 'Confirmar Eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.messageService.add({ 
          severity: 'warn', 
          summary: 'Solicitud recibida', 
          detail: 'Se ha notificado al responsable de datos sobre tu solicitud de baja.' 
        });
        this.privacyService.solicitarAccion('ELIMINACION', 'El usuario solicita la eliminación de su cuenta y datos.').pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
      }
    });
  }

  private cargarMisActividades(idEstudiante: string): void {
    this.actividadEstudianteService.getByIdEstudiante(idEstudiante).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actividades) => this.misActividades.set(actividades),
      error: (err) => console.error('Error fetching mis actividades:', err)
    });
  }

  abrirEvidencia(fileName: string): void {
    if (!fileName) return;
    this.actividadEstudianteService.getArchivo(fileName).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url);
      },
      error: (err) => {
        console.error('Error al abrir archivo de evidencia:', err);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo abrir el archivo de evidencia.'
        });
      }
    });
  }

  abrirModalRegistro(): void {
    const postulacion = this.postulacionAceptada();
    if (!postulacion) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Atención',
        detail: 'Debes tener una postulación aceptada para registrar horas.'
      });
      return;
    }

    const ref = this.dialogService.open(ModalRegistroActividadComponent, {
      header: 'Registro de Horas',
      width: '550px',
      contentStyle: { overflow: 'auto' },
      baseZIndex: 10000,
      data: {
        postulacion: postulacion,
        misActividades: this.misActividades
      },
      breakpoints: {
        '960px': '75vw',
        '640px': '90vw'
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result) {
        const tokenPayload = this.authService.currentUser();
        const ssId = (tokenPayload as any)?.['ss-id'];
        if (ssId) {
          this.cargarMisActividades(ssId);
          this.cargarEstadoCertificado();
        }
      }
    });
  }

  abrirModalEvaluacion(): void {
    const postulacion = this.postulacionFinalizada() || this.postulacionAceptada();
    if (!postulacion) return;

    const ref = this.dialogService.open(ModalEvaluacionComponent, {
      header: 'Evalúa tu Servicio Social',
      width: '500px',
      data: {
        tipo: 'estudiante',
        postulacionId: postulacion.id
      }
    });

    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((enviado: boolean) => {
      if (enviado) {
        this.yaEvaluado.set(true);
      }
    });
  }


  readonly tablaActividades = computed(() => {
    const offerActs = this.actividadesOferta();
    const myActs = this.misActividades();
    const postulacion = this.postulacionAceptada();

    if (!postulacion) return [];

    return offerActs.map((act) => {
      const submission = myActs.find((ma) => ma.idActividad === act.id);
      let estado = 'Sin enviar';
      if (submission) {
        estado = submission.asistencia ? 'Aprobado' : 'Pendiente';
      }

      
      const fechaAceptado = postulacion.fechaAceptado ? new Date(postulacion.fechaAceptado) : new Date();
      const fechaActividad = new Date(act.horaInicio);
      const diffMs = fechaActividad.getTime() - fechaAceptado.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      const semanaNum = Math.max(1, Math.floor(diffDays / 7) + 1);

      return {
        semana: `Semana ${semanaNum}`,
        fecha: act.horaInicio,
        actividad: act.titulo,
        horas: act.valorHoras,
        estado: estado,
        archivoEvidencia: submission?.archivoEvidencia || null,
      };
    });
  });

  readonly etapas = computed<Etapa[]>(() => {
    const data = this.postulaciones();
    const ets: Etapa[] = [
      {
        numero: 1,
        titulo: 'Inscripción y documentos',
        subtitulo: 'Pendiente',
        estado: 'pendiente',
      },
      {
        numero: 2,
        titulo: 'Asignación de entidad',
        subtitulo: 'Pendiente',
        estado: 'pendiente',
      },
      {
        numero: 3,
        titulo: 'Cumplimiento de horas',
        subtitulo: 'Pendiente',
        estado: 'pendiente',
      },
      {
        numero: 4,
        titulo: 'Evaluación por entidad',
        subtitulo: 'Pendiente',
        estado: 'pendiente',
      },
    ];

    const postulacionAceptada = data.find((p) => p.estado === true);

    
    if (data.length === 0) {
      ets[0].subtitulo = 'Debes realizar la postulacion a una oferta de servicio social';
      ets[0].estado = 'activa';
    } else if (postulacionAceptada) {
      const fecha = postulacionAceptada.fechaAceptado
        ? new Date(postulacionAceptada.fechaAceptado).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
        : 'Pendiente';
      ets[0].subtitulo = `Completado · ${fecha}`;
      ets[0].estado = 'completada';
    } else {
      ets[0].subtitulo = 'esperando aceptacion de tu postulacion';
      ets[0].estado = 'activa';
    }

    
    if (ets[0].estado === 'completada' && postulacionAceptada) {
      ets[1].subtitulo = postulacionAceptada.nombreOferta;
      ets[1].estado = 'completada';
    } else if (ets[0].estado === 'activa') {
      ets[1].subtitulo = 'pendiente';
      ets[1].estado = 'pendiente';
    }

    
    const hrsDon = this.horasCompletadas();
    const hrsTot = this.horasTotales();

    if (ets[1].estado === 'completada') {
      if (hrsDon >= hrsTot) {
        ets[2].subtitulo = `${hrsDon}/${hrsTot}h · Completado`;
        ets[2].estado = 'completada';
      } else {
        ets[2].subtitulo = `${hrsDon}/${hrsTot}h · En curso`;
        ets[2].estado = 'activa';
      }
    } else {
      ets[2].subtitulo = 'pendiente';
      ets[2].estado = 'pendiente';
    }

    
    if (ets[2].estado === 'completada') {
      ets[3].titulo = 'Certificado de cumplimiento';
      if (this.certificadoEstado()?.habilitado) {
        ets[3].subtitulo = 'Habilitado para descarga';
        ets[3].estado = 'activa';
      } else {
        ets[3].subtitulo = 'Pendiente por completar horas';
        ets[3].estado = 'activa';
      }
    } else {
      ets[3].subtitulo = 'pendiente';
      ets[3].estado = 'pendiente';
    }

    return ets;
  });

  private cargarAnuncios(): void {
    this.anuncioService.getAnuncios().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resp) => this.anuncios.set(resp),
      error: (err) => console.error('Error fetching anuncios:', err)
    });
  }

  marcarAnuncioLeido(anuncio: AnuncioResponse): void {
    if (anuncio.leido) return;
    this.anuncioService.marcarComoLeido(anuncio.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.anuncios.update(list => list.map(a => a.id === anuncio.id ? { ...a, leido: true } : a));
      }
    });
  }

  readonly notificacionesHoy = computed<Notificacion[]>(() => {
    const hoy = new Date();
    return this.anuncios()
      .filter(a => {
        const d = new Date(a.fechaPublicacion);
        return d.getDate() === hoy.getDate() && d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear();
      })
      .map(a => ({
        icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle',
        texto: a.titulo,
        detalle: a.contenido,
        activa: !a.leido,
        raw: a // Guardamos la referencia para el click
      }));
  });

  readonly notificacionesAyer = computed<Notificacion[]>(() => {
    const hoy = new Date();
    return this.anuncios()
      .filter(a => {
        const d = new Date(a.fechaPublicacion);
        // Simplificado: si no es hoy, va a ayer/anteriores
        return !(d.getDate() === hoy.getDate() && d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear());
      })
      .map(a => ({
        icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle',
        texto: a.titulo,
        detalle: a.contenido,
        activa: !a.leido,
        raw: a
      }));
  });

  readonly actividades = signal<Actividad[]>([
    {
      semana: 'Semana 22',
      fecha: '14 · Febrero',
      actividad: 'Apoyo de defensa personal comunitario',
      horas: 4,
      estado: 'Aprobado',
    },
    {
      semana: 'Semana 22',
      fecha: '10 · Febrero',
      actividad: 'Taller hábitos saludables',
      horas: 6,
      estado: 'Aprobado',
    },
    {
      semana: 'Semana 20',
      fecha: '22 · Enero',
      actividad: 'Campaña de prevención contra el hurto armado',
      horas: 6,
      estado: 'Pendiente',
    },
  ]);

  readonly tipSemana = signal(
    '"Documentar las actividades con fotos y reflexiones hace que la bitácora sea más detallada, mostrando tu compromiso y enriquecimiento en tu evaluación final."'
  );
  readonly autorTip = signal('–Coordinadora Académica');

  readonly paginaActual = signal(1);
  readonly totalPaginas = signal(68);

  getEstadoSeverity(estado: string): 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast' {
    switch (estado) {
      case 'Aprobado': return 'success';
      case 'Pendiente': return 'warn';
      case 'Rechazado': return 'danger';
      case 'Sin enviar': return 'secondary';
      default: return 'info';
    }
  }

  getEtapaIconClass(estado: string): string {
    switch (estado) {
      case 'completada': return 'pi pi-check';
      case 'activa': return 'pi pi-spin pi-spinner';
      default: return '';
    }
  }
}