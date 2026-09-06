import { TipoCambio, TipoCambioMeta, FormatoExport, AuditoriaFilterState, AuditoriaFilterDTO } from '../models/auditoria.model';

export const TIPOS_CAMBIO = [
  { label: 'Creación', value: 'CREACION' as TipoCambio, icon: 'pi pi-plus-circle', severity: 'success' as const, chipClass: 'bg-success text-success-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Edición', value: 'EDICION' as TipoCambio, icon: 'pi pi-pen-to-square', severity: 'info' as const, chipClass: 'bg-info text-info-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Eliminación', value: 'ELIMINACION' as TipoCambio, icon: 'pi pi-trash', severity: 'danger' as const, chipClass: 'bg-danger text-danger-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Cambio de Estado', value: 'CAMBIO_ESTADO' as TipoCambio, icon: 'pi pi-refresh', severity: 'warn' as const, chipClass: 'bg-warn text-warn-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
  { label: 'Cambio de Rol', value: 'CAMBIO_ROL' as TipoCambio, icon: 'pi pi-shield', severity: 'contrast' as const, chipClass: 'bg-contrast text-contrast-600 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase' },
] as const;

export const EXPORT_EXTENSIONS: Record<FormatoExport, string> = {
  pdf: 'pdf',
  excel: 'xlsx',
};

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
