import { SeguimientoEstado } from '../models/coordinador.model';

export type TrackingSeverity = 'emerald' | 'amber' | 'sky' | 'slate';

export const TRACKING_SEVERITY: Record<SeguimientoEstado, TrackingSeverity> = {
  Finalizado: 'emerald',
  'En proceso': 'amber',
  Iniciado: 'sky'
};

const TRACKING_BAR_SEVERITY: Record<SeguimientoEstado, TrackingSeverity> = {
  Finalizado: 'slate',
  'En proceso': 'amber',
  Iniciado: 'slate'
};

export const TRACKING_STATUS_OPTIONS: { label: string; value: SeguimientoEstado | null }[] = [
  { label: 'Todos los estados', value: null },
  { label: 'Finalizado', value: 'Finalizado' },
  { label: 'En proceso', value: 'En proceso' },
  { label: 'Iniciado', value: 'Iniciado' }
];

export function trackingSeverity(estado: SeguimientoEstado): TrackingSeverity {
  return TRACKING_SEVERITY[estado];
}

export function barSeverity(estado: SeguimientoEstado): TrackingSeverity {
  return TRACKING_BAR_SEVERITY[estado];
}

const TRACKING_BADGE_CLASSES: Record<SeguimientoEstado, string> = {
  Finalizado: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  'En proceso': 'bg-amber-50 text-amber-700 border-amber-100',
  Iniciado: 'bg-sky-50 text-sky-700 border-sky-100'
};

const TRACKING_DOT_CLASSES: Record<SeguimientoEstado, string> = {
  Finalizado: 'text-emerald-500',
  'En proceso': 'text-amber-500',
  Iniciado: 'text-sky-500'
};

export function trackingBadgeClass(estado: SeguimientoEstado): string {
  return TRACKING_BADGE_CLASSES[estado];
}

export function trackingDotClass(estado: SeguimientoEstado): string {
  return TRACKING_DOT_CLASSES[estado];
}