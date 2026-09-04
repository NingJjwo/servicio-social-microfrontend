import { Injectable, inject, signal, computed } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from 'feature-auth';
import { AnuncioService } from './anuncio.service';
import { PostulacionService } from './postulacion.service';
import { ActividadEstudianteService } from './actividad-estudiante.service';
import { CertificadoService } from './certificado.service';
import { OfertaEntidadService } from './oferta-entidad.service';
import { EntidadService } from './entidad.service';
import { WebsocketService } from './websocket.service';
import {
  NotificacionItem,
  FiltroNotificacion
} from '@models/notificacion.model';

@Injectable({
  providedIn: 'root'
})
export class NotificacionService {
  private readonly authService = inject(AuthService);
  private readonly anuncioService = inject(AnuncioService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly actividadEstudianteService = inject(ActividadEstudianteService);
  private readonly certificadoService = inject(CertificadoService);
  private readonly ofertaEntidadService = inject(OfertaEntidadService);
  private readonly entidadService = inject(EntidadService);
  private readonly websocketService = inject(WebsocketService);

  private liveSubscribed = false;

  readonly notificaciones = signal<NotificacionItem[]>([]);
  readonly filtroActivo = signal<FiltroNotificacion>('todas');
  readonly cargando = signal<boolean>(false);

  readonly noLeidasCount = computed(() => {
    return this.notificaciones().filter(n => !n.leida).length;
  });

  readonly notificacionesFiltradas = computed(() => {
    const lista = this.notificaciones();
    const filtro = this.filtroActivo();

    switch (filtro) {
      case 'no_leidas':
        return lista.filter(n => !n.leida);
      case 'academicas':
        return lista.filter(n =>
          n.tipo === 'POSTULACION_ESTADO' ||
          n.tipo === 'BITACORA_RECHAZADA' ||
          n.tipo === 'CERTIFICADO_DISPONIBLE' ||
          n.tipo === 'ACTIVIDAD_POR_APROBAR'
        );
      case 'alertas':
        return lista.filter(n =>
          n.categoria === 'alerta' ||
          n.categoria === 'urgente' ||
          n.tipo === 'PERIODO_RECORDATORIO' ||
          n.tipo === 'BITACORA_RECHAZADA' ||
          n.tipo === 'ACTIVIDAD_POR_APROBAR'
        );
      case 'todas':
      default:
        return lista;
    }
  });

  private getStorageKey(userId: string): string {
    return `ss_notif_read_${userId}`;
  }

  private getReadIds(userId: string): Set<string> {
    try {
      const raw = localStorage.getItem(this.getStorageKey(userId));
      if (!raw) return new Set<string>();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set<string>(parsed) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }

  private saveReadIds(userId: string, readIds: Set<string>): void {
    try {
      localStorage.setItem(this.getStorageKey(userId), JSON.stringify(Array.from(readIds)));
    } catch (e) {
      console.warn('[Notificaciones] Error guardando estado en localStorage:', e);
    }
  }

  cargarNotificaciones(rol: string): void {
    const token = this.authService.currentUser();
    const ssId = (token as any)?.['ss-id'];
    if (!ssId) {
      this.notificaciones.set([]);
      return;
    }

    this.inicializarLiveWebsocket(ssId, rol);

    this.cargando.set(true);
    const readIds = this.getReadIds(ssId);

    if (rol === 'Estudiante') {
      forkJoin({
        anuncios: this.anuncioService.getAnuncios().pipe(catchError(() => of([]))),
        postulaciones: this.postulacionService.getByEstudiante(ssId).pipe(catchError(() => of([]))),
        actividades: this.actividadEstudianteService.getByIdEstudiante(ssId).pipe(catchError(() => of([]))),
        certificado: this.certificadoService.getEstado().pipe(catchError(() => of(null))),
        ofertas: this.ofertaEntidadService.getAll().pipe(catchError(() => of([])))
      }).subscribe({
        next: ({ anuncios, postulaciones, actividades, certificado, ofertas }) => {
          const items: NotificacionItem[] = [];

          // Anuncios institucionales
          if (Array.isArray(anuncios)) {
            anuncios.forEach(a => {
              const id = `anuncio-${a.id}`;
              items.push({
                id,
                tipo: 'ANUNCIO_INSTITUCIONAL',
                titulo: a.titulo,
                mensaje: a.contenido,
                fecha: a.fechaPublicacion,
                leida: a.leido || readIds.has(id),
                categoria: a.urgente ? 'urgente' : 'informativo',
                icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-megaphone',
                metadata: { anuncioId: a.id }
              });
            });
          }

          // Postulaciones (Estado: Aceptada o Rechazada)
          if (Array.isArray(postulaciones)) {
            postulaciones.forEach(p => {
              const isAccepted = p.estado === true || String(p.estado) === 'true';
              const isRejected = p.rechazado === true || String(p.rechazado) === 'true';

              if (isAccepted || isRejected) {
                const id = `postulacion-${p.id}`;
                const plazaNombre = p.nombreOferta || 'Plaza de Servicio Social';

                items.push({
                  id,
                  tipo: 'POSTULACION_ESTADO',
                  titulo: isAccepted ? '¡Postulación Aceptada!' : 'Postulación No Seleccionada',
                  mensaje: isAccepted
                    ? `Tu postulación para "${plazaNombre}" ha sido aprobada.`
                    : `Tu postulación para "${plazaNombre}" no fue seleccionada en esta ocasión.`,
                  detalle: isAccepted
                    ? 'Coordina el inicio de tus actividades con la entidad en la plataforma.'
                    : 'Puedes revisar nuevas plazas en el catálogo de ofertas.',
                  fecha: p.fechaAceptado || new Date().toISOString(),
                  leida: readIds.has(id),
                  categoria: isAccepted ? 'exito' : 'alerta',
                  icono: isAccepted ? 'pi pi-check-circle' : 'pi pi-times-circle',
                  rutaAccion: '/estudiante',
                  textoAccion: 'Ver mis postulaciones',
                  metadata: { postulacionId: p.id, estado: isAccepted }
                });
              }
            });
          }

          // Bitácoras / Actividades Rechazadas u Observadas
          if (Array.isArray(actividades)) {
            actividades.forEach(ae => {
              const esRechazada = ae.asistencia === false && !!ae.observacion;

              if (esRechazada) {
                const id = `actividad-rechazada-${ae.id}`;
                const motivo = ae.observacion;

                items.push({
                  id,
                  tipo: 'BITACORA_RECHAZADA',
                  titulo: 'Evidencia de Actividad Observada',
                  mensaje: 'Tu bitácora registrada tiene observaciones del evaluador.',
                  detalle: `Motivo: "${motivo}"`,
                  fecha: new Date().toISOString(),
                  leida: readIds.has(id),
                  categoria: 'alerta',
                  icono: 'pi pi-exclamation-circle',
                  rutaAccion: '/estudiante',
                  textoAccion: 'Corregir bitácora',
                  metadata: { actividadEstudianteId: ae.id, motivo }
                });
              }
            });
          }

          // Recordatorio de cierre de periodo (si faltan horas o < 80h)
          if (certificado && certificado.horasValidadas !== undefined) {
            const requeridas = certificado.horasRequeridas || 80;
            const validadas = certificado.horasValidadas || 0;

            if (validadas < requeridas) {
              const id = `recordatorio-cierre-periodo`;
              const faltantes = requeridas - validadas;

              items.push({
                id,
                tipo: 'PERIODO_RECORDATORIO',
                titulo: 'Recordatorio de Cierre de Periodo',
                mensaje: `Tienes ${validadas} de ${requeridas} horas completadas (${faltantes} horas restantes).`,
                detalle: 'Asegúrate de registrar y subir todas tus bitácoras antes de la fecha límite.',
                fecha: new Date().toISOString(),
                leida: readIds.has(id),
                categoria: 'alerta',
                icono: 'pi pi-clock',
                rutaAccion: '/estudiante',
                textoAccion: 'Ver mi progreso'
              });
            }

            // Certificado Disponible
            if (certificado.habilitado) {
              const id = `certificado-disponible-${ssId}`;
              items.push({
                id,
                tipo: 'CERTIFICADO_DISPONIBLE',
                titulo: '¡Certificado de Servicio Social Disponible!',
                mensaje: 'Has completado el 100% de las horas requeridas de Servicio Social.',
                detalle: 'Tu certificado oficial está listo para descarga en formato PDF.',
                fecha: new Date().toISOString(),
                leida: readIds.has(id),
                categoria: 'exito',
                icono: 'pi pi-file-pdf',
                rutaAccion: '/estudiante',
                textoAccion: 'Descargar certificado'
              });
            }
          }

          // Nuevas Plazas en oferta
          if (Array.isArray(ofertas) && ofertas.length > 0) {
            const ultimasOfertas = ofertas
              .filter(o => o.cupos > 0)
              .slice(0, 3);

            ultimasOfertas.forEach(o => {
              const id = `nueva-plaza-${o.id}`;
              const entidadNombre = o.nombreEntidad || 'Entidad';
              items.push({
                id,
                tipo: 'NUEVA_PLAZA',
                titulo: 'Nueva Plaza Publicada',
                mensaje: `"${o.nombre}" con ${entidadNombre}`,
                detalle: `${o.cupos} cupos disponibles · ${o.municipio || 'Nariño'}`,
                fecha: o.fechaInicio || new Date().toISOString(),
                leida: readIds.has(id),
                categoria: 'informativo',
                icono: 'pi pi-briefcase',
                rutaAccion: '/catalogo-entidades',
                textoAccion: 'Ver oferta'
              });
            });
          }

          // Ordenar cronológicamente
          items.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
          this.notificaciones.set(items);
          this.cargando.set(false);
        },
        error: (err) => {
          console.error('[Notificaciones] Error cargando notificaciones de estudiante:', err);
          this.cargando.set(false);
        }
      });
    } else if (rol === 'Entidad') {
      forkJoin({
        anuncios: this.anuncioService.getAnuncios().pipe(catchError(() => of([]))),
        resumen: this.entidadService.getDashboardResumen().pipe(catchError(() => of(null)))
      }).subscribe({
        next: ({ anuncios, resumen }) => {
          const items: NotificacionItem[] = [];

          if (Array.isArray(anuncios)) {
            anuncios.forEach(a => {
              const id = `anuncio-${a.id}`;
              items.push({
                id,
                tipo: 'ANUNCIO_INSTITUCIONAL',
                titulo: a.titulo,
                mensaje: a.contenido,
                fecha: a.fechaPublicacion,
                leida: a.leido || readIds.has(id),
                categoria: a.urgente ? 'urgente' : 'informativo',
                icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-megaphone',
                metadata: { anuncioId: a.id }
              });
            });
          }

          if (resumen && resumen.totalActividadesPorAprobar > 0) {
            const id = `entidad-pendientes-actividades`;
            items.push({
              id,
              tipo: 'ACTIVIDAD_POR_APROBAR',
              titulo: 'Actividades Pendientes de Aprobación',
              mensaje: `Tienes ${resumen.totalActividadesPorAprobar} evidencia(s) de estudiantes esperando tu revisión y aprobación.`,
              detalle: 'Ingresa a tus plazas para revisar la asistencia y calificar horas.',
              fecha: new Date().toISOString(),
              leida: readIds.has(id),
              categoria: 'alerta',
              icono: 'pi pi-clock',
              rutaAccion: '/entidad/plazas',
              textoAccion: 'Revisar actividades'
            });
          }

          items.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
          this.notificaciones.set(items);
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false)
      });
    } else {
      // Coordinador / Admin
      this.anuncioService.getAnuncios().pipe(catchError(() => of([]))).subscribe({
        next: (anuncios) => {
          const items: NotificacionItem[] = [];
          if (Array.isArray(anuncios)) {
            anuncios.forEach(a => {
              const id = `anuncio-${a.id}`;
              items.push({
                id,
                tipo: 'ANUNCIO_INSTITUCIONAL',
                titulo: a.titulo,
                mensaje: a.contenido,
                fecha: a.fechaPublicacion,
                leida: a.leido || readIds.has(id),
                categoria: a.urgente ? 'urgente' : 'informativo',
                icono: a.urgente ? 'pi pi-exclamation-triangle' : 'pi pi-megaphone',
                metadata: { anuncioId: a.id }
              });
            });
          }

          if (rol === 'Coordinador' || rol === 'Admin') {
            const id = `coord-resumen-certificados`;
            items.push({
              id,
              tipo: 'CERTIFICADO_DISPONIBLE',
              titulo: 'Módulo de Certificados y Validación',
              mensaje: 'Revisa y valida los certificados de estudiantes con horas completadas.',
              detalle: 'Accede a la sección de validación para gestionar las solicitudes.',
              fecha: new Date().toISOString(),
              leida: readIds.has(id),
              categoria: 'academico',
              icono: 'pi pi-verified',
              rutaAccion: '/coordinador/inicio',
              textoAccion: 'Ir al panel'
            });
          }

          items.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
          this.notificaciones.set(items);
          this.cargando.set(false);
        },
        error: () => this.cargando.set(false)
      });
    }
  }

  marcarComoLeida(id: string): void {
    const token = this.authService.currentUser();
    const ssId = (token as any)?.['ss-id'];
    if (!ssId) return;

    const readIds = this.getReadIds(ssId);
    readIds.add(id);
    this.saveReadIds(ssId, readIds);

    const actual = this.notificaciones();
    const item = actual.find(n => n.id === id);

    if (item && item.tipo === 'ANUNCIO_INSTITUCIONAL' && item.metadata?.['anuncioId']) {
      this.anuncioService.marcarComoLeido(item.metadata['anuncioId']).subscribe({
        error: (e) => console.warn('[Notificaciones] Error en marcarComoLeido backend:', e)
      });
    }

    this.notificaciones.set(
      actual.map(n => n.id === id ? { ...n, leida: true } : n)
    );
  }

  marcarTodasComoLeidas(): void {
    const token = this.authService.currentUser();
    const ssId = (token as any)?.['ss-id'];
    if (!ssId) return;

    const readIds = this.getReadIds(ssId);
    const actual = this.notificaciones();

    actual.forEach(n => {
      readIds.add(n.id);
      if (n.tipo === 'ANUNCIO_INSTITUCIONAL' && n.metadata?.['anuncioId'] && !n.leida) {
        this.anuncioService.marcarComoLeido(n.metadata['anuncioId']).subscribe({
          error: (e) => console.warn('[Notificaciones] Error backend en marcar anuncio:', e)
        });
      }
    });

    this.saveReadIds(ssId, readIds);
    this.notificaciones.set(actual.map(n => ({ ...n, leida: true })));
  }

  eliminarNotificacion(id: string): void {
    this.marcarComoLeida(id);
    this.notificaciones.set(this.notificaciones().filter(n => n.id !== id));
  }

  private inicializarLiveWebsocket(ssId: string, rol: string): void {
    if (this.liveSubscribed) return;
    this.liveSubscribed = true;

    this.websocketService.connect();

    this.websocketService.subscribeTopic('/topic/notificaciones').subscribe({
      next: (payload) => {
        if (payload) {
          this.recibirNotificacionLive(payload);
        }
      }
    });

    if (rol === 'Estudiante') {
      this.websocketService.subscribeTopic(`/topic/notificaciones/${ssId}`).subscribe({
        next: (payload) => {
          if (payload) {
            this.recibirNotificacionLive(payload);
          }
        }
      });
    } else if (rol === 'Entidad') {
      this.websocketService.subscribeTopic('/topic/notificaciones/entidad').subscribe({
        next: (payload) => {
          if (payload) {
            this.recibirNotificacionLive(payload);
          }
        }
      });
      const token = this.authService.currentUser();
      const entidadId = (token as any)?.['id_ent_ss'] || (token as any)?.['ss-id-ent-edu'];
      if (entidadId) {
        this.websocketService.subscribeTopic(`/topic/notificaciones/entidad/${entidadId}`).subscribe({
          next: (payload) => {
            if (payload) {
              this.recibirNotificacionLive(payload);
            }
          }
        });
      }
    } else if (rol === 'Coordinador' || rol === 'Admin') {
      this.websocketService.subscribeTopic('/topic/notificaciones/coordinacion').subscribe({
        next: (payload) => {
          if (payload) {
            this.recibirNotificacionLive(payload);
          }
        }
      });
    }
  }

  private recibirNotificacionLive(payload: any): void {
    const id = `live-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const nuevoItem: NotificacionItem = {
      id,
      tipo: payload.tipo || 'ANUNCIO_INSTITUCIONAL',
      titulo: payload.titulo || 'Nueva Notificación',
      mensaje: payload.mensaje || payload.motivo || payload.plaza || payload.estudiante || 'Actualización en el sistema.',
      detalle: payload.motivo ? `Motivo: "${payload.motivo}"` : undefined,
      fecha: payload.fecha || new Date().toISOString(),
      leida: false,
      categoria: payload.tipo === 'BITACORA_RECHAZADA' || payload.tipo === 'ACTIVIDAD_POR_APROBAR' ? 'alerta' : (payload.estado === false ? 'alerta' : 'exito'),
      icono: payload.tipo === 'BITACORA_RECHAZADA' ? 'pi pi-exclamation-circle' : (payload.tipo === 'ACTIVIDAD_POR_APROBAR' ? 'pi pi-clock' : 'pi pi-bell'),
      rutaAccion: payload.tipo === 'ACTIVIDAD_POR_APROBAR' ? '/entidad/plazas' : undefined,
      textoAccion: payload.tipo === 'ACTIVIDAD_POR_APROBAR' ? 'Revisar' : undefined
    };

    this.notificaciones.update(actual => [nuevoItem, ...actual]);
  }

  setFiltro(filtro: FiltroNotificacion): void {
    this.filtroActivo.set(filtro);
  }
}
