/** Representa un registro de auditoría devuelto por el backend */
export interface AuditoriaResponseDTO {
  id: string;
  /** UUID del usuario que realizó la acción */
  idUsuario: string;
  /** Nombre completo del usuario */
  nombreUsuario: string;
  /** Fecha y hora del evento en ISO-8601 */
  fecha: string;
  /** Tipo de cambio: CREACION | EDICION | ELIMINACION | CAMBIO_ESTADO | CAMBIO_ROL */
  tipoCambio: string;
  /** Entidad o módulo afectado */
  entidadAfectada?: string;
  /** Campo específico modificado */
  campoModificado?: string;
  /** Valor anterior del campo */
  valorAnterior?: string;
  /** Valor nuevo del campo */
  valorNuevo?: string;
  /** Descripción adicional del evento */
  descripcion?: string;
  /** JSON o detalle del cambio realizado */
  cambio?: string;
  /** Indica si el registro fue revertido */
  revertido?: boolean;
}

/** Parámetros de filtro para el endpoint /filtrar */
export interface AuditoriaFilterDTO {
  tipoCambio?: string;
  idUsuario?: string;
  fechaDesde?: string;  // ISO-8601 LocalDateTime
  fechaHasta?: string;  // ISO-8601 LocalDateTime
  sort?: string;
}

/** Respuesta paginada estándar de Spring (Page<T>) */
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;  // página actual (0-indexed)
}

/** Tipos de cambio disponibles para filtrar */
export const TIPOS_CAMBIO = [
  { label: 'Creación',        value: 'CREACION' },
  { label: 'Edición',         value: 'EDICION' },
  { label: 'Eliminación',     value: 'ELIMINACION' },
  { label: 'Cambio de Estado', value: 'CAMBIO_ESTADO' },
  { label: 'Cambio de Rol',   value: 'CAMBIO_ROL' },
] as const;
