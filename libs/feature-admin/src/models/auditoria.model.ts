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
  { label: 'Creación', value: 'CREACION', icon: 'pi pi-plus-circle', severity: 'success', chipClass: 'bg-success text-success-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Edición', value: 'EDICION', icon: 'pi pi-pen-to-square', severity: 'info', chipClass: 'bg-info text-info-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Eliminación', value: 'ELIMINACION', icon: 'pi pi-trash', severity: 'danger', chipClass: 'bg-danger text-danger-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Cambio de Estado', value: 'CAMBIO_ESTADO', icon: 'pi pi-refresh', severity: 'warn', chipClass: 'bg-warn text-warn-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Cambio de Rol', value: 'CAMBIO_ROL', icon: 'pi pi-shield', severity: 'contrast', chipClass: 'bg-contrast text-contrast-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
] as const;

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
  tipoCambio: string | null;
  idUsuario: string | null;
  fechaDesde: Date | null;
  fechaHasta: Date | null;
}

export function getTipoMeta(tipoCambio?: string): TipoCambioMeta {
  const base = TIPOS_CAMBIO.find((t) => t.value === tipoCambio);
  if (base) {
    return {
      label: base.label,
      icon: base.icon,
      severity: base.severity,
      chipClass: base.chipClass,
    };
  }
  return {
    label: tipoCambio ?? '',
    icon: 'pi pi-info-circle',
    severity: 'secondary',
    chipClass: 'bg-secondary text-secondary-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase',
  };
}