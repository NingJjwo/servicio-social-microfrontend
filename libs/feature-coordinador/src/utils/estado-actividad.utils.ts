import { EstadoActividad } from '../models/coordinador.model';

export type BadgeSeverity = 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast';

export const ESTADO_ACTIVIDAD_SEVERITY: Record<EstadoActividad, BadgeSeverity> = {
  Validado: 'success',
  Inasistencia: 'secondary'
};

export function getSeverity(estado: EstadoActividad): BadgeSeverity {
  return ESTADO_ACTIVIDAD_SEVERITY[estado];
}