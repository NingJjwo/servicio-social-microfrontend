export type TipoNotificacion =
  | 'POSTULACION_ESTADO'
  | 'BITACORA_RECHAZADA'
  | 'PERIODO_RECORDATORIO'
  | 'NUEVA_PLAZA'
  | 'CERTIFICADO_DISPONIBLE'
  | 'ANUNCIO_INSTITUCIONAL'
  | 'ACTIVIDAD_POR_APROBAR';

export type CategoriaNotificacion = 'academico' | 'urgente' | 'alerta' | 'informativo' | 'exito';

export interface NotificacionItem {
  id: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  detalle?: string;
  fecha: Date | string;
  leida: boolean;
  categoria: CategoriaNotificacion;
  icono: string;
  rutaAccion?: string;
  textoAccion?: string;
  metadata?: Record<string, any>;
}

export type FiltroNotificacion = 'todas' | 'no_leidas' | 'academicas' | 'alertas';

export interface NotificacionLivePayload {
  tipo?: string;
  titulo?: string;
  mensaje?: string;
  motivo?: string;
  plaza?: string;
  estudiante?: string;
  fecha?: string;
  estado?: boolean;
}
