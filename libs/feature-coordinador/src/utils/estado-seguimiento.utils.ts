import { SeguimientoEstado } from '../models/coordinador.model';

export type TrackingSeverity = 'emerald' | 'amber' | 'sky' | 'rose';

export const TRACKING_SEVERITY: Record<SeguimientoEstado, TrackingSeverity> = {
  Finalizado: 'emerald',
  'En proceso': 'amber',
  Iniciado: 'sky'
};

export const TRACKING_STATUS_OPTIONS: { label: string; value: SeguimientoEstado | null }[] = [
  { label: 'Todos los estados', value: null },
  { label: 'Finalizado', value: 'Finalizado' },
  { label: 'En proceso', value: 'En proceso' },
  { label: 'Iniciado', value: 'Iniciado' }
];

export function trackingSeverity(estado: SeguimientoEstado, alertaCritica: boolean): TrackingSeverity {
  if (alertaCritica) return 'rose';
  return TRACKING_SEVERITY[estado];
}