export interface AuditoriaResponseDTO {
  id: string;
  idUsuario: string;
  nombreUsuario: string;
  fecha: string;
  tipoCambio: TipoCambio | string;
  entidadAfectada?: string;
  campoModificado?: string;
  valorAnterior?: string;
  valorNuevo?: string;
  descripcion?: string;
  cambio?: string;
  revertido?: boolean;
}

export interface AuditoriaFilterDTO {
  tipoCambio?: TipoCambio | string;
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

export type TipoCambio = 'CREACION' | 'EDICION' | 'ELIMINACION' | 'CAMBIO_ESTADO' | 'CAMBIO_ROL';

export interface TipoCambioMeta {
  label: string;
  icon: string;
  severity: 'success' | 'info' | 'warn' | 'danger' | 'contrast' | 'secondary';
  chipClass: string;
}

export type AuditoriaRow = AuditoriaResponseDTO & {
  tipoMeta: TipoCambioMeta;
  iniciales: string;
};

export type FormatoExport = 'pdf' | 'excel';

export interface AuditoriaFilterState {
  tipoCambio: TipoCambio | string | null;
  idUsuario: string | null;
  fechaDesde: Date | null;
  fechaHasta: Date | null;
}