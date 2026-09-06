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
] as const;

export type TipoCambio = (typeof TIPOS_CAMBIO)[number]['value'];

export interface TipoCambioMeta {
  label: string;
  icon: string;
  severity: 'success' | 'info' | 'warn' | 'danger' | 'contrast' | 'secondary';
  chipClass: string;
}

const TIPO_META_MAP = new Map<string, TipoCambioMeta>(
  TIPOS_CAMBIO.map((t) => [
    t.value,
    {
      label: t.label,
      icon: t.icon,
      severity: t.severity,
      chipClass: t.chipClass,
    },
  ])
);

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

export function getTipoMeta(tipoCambio?: string): TipoCambioMeta {
  if (tipoCambio && TIPO_META_MAP.has(tipoCambio)) {
    return TIPO_META_MAP.get(tipoCambio)!;
  }
  return {
    label: tipoCambio ?? '',
    icon: 'pi pi-info-circle',
    severity: 'secondary',
    chipClass: 'bg-secondary text-secondary-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase',
  };
}

export function hayFiltrosActivos(f: AuditoriaFilterState): boolean {
  return !!(f.tipoCambio || f.idUsuario || f.fechaDesde || f.fechaHasta);
}

export function toFilterDTO(f: AuditoriaFilterState, sort = 'fecha,desc'): AuditoriaFilterDTO {
  return {
    tipoCambio: f.tipoCambio ?? undefined,
    idUsuario: f.idUsuario ?? undefined,
    fechaDesde: f.fechaDesde?.toISOString(),
    fechaHasta: f.fechaHasta?.toISOString(),
    sort,
  };
}

export function extractInitials(nombre?: string | null): string {
  return (nombre ?? 'U')
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join('')
    .toUpperCase();
}