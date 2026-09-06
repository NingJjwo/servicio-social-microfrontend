export interface AuditoriaResponseDTO {
  id: string;
  idUsuario: string;
  nombreUsuario: string;
  fecha: string;
  tipoCambio: string;
  entidadAfectada?: string;
  campoModificado?: string;
  valorAnterior?: string;
  valorNuevo?: string;
  descripcion?: string;
  cambio?: string;
  revertido?: boolean;
}

export interface AuditoriaFilterDTO {
  tipoCambio?: string;
  idUsuario?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  sort?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const TIPOS_CAMBIO = [
  { label: 'Creación', value: 'CREACION' },
  { label: 'Edición', value: 'EDICION' },
  { label: 'Eliminación', value: 'ELIMINACION' },
  { label: 'Cambio de Estado', value: 'CAMBIO_ESTADO' },
  { label: 'Cambio de Rol', value: 'CAMBIO_ROL' },
] as const;