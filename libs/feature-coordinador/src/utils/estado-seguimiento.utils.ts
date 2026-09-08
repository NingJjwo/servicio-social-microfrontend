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