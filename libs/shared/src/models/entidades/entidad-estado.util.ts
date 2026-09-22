import { EstadoEntidad } from './entidad.model';

export type EstadoEntidadSeverity = 'success' | 'warn' | 'danger' | 'secondary' | 'info' | 'contrast';

export const ENTIDAD_ESTADO_SEVERITY: Record<EstadoEntidad, EstadoEntidadSeverity> = {
  [EstadoEntidad.ACTIVA]: 'success',
  [EstadoEntidad.PENDIENTE_VALIDACION]: 'warn',
  [EstadoEntidad.RECHAZADA]: 'danger',
  [EstadoEntidad.SUSPENDIDA]: 'secondary'
};

export const ENTIDAD_ESTADO_LABEL: Record<EstadoEntidad, string> = {
  [EstadoEntidad.ACTIVA]: 'Activa',
  [EstadoEntidad.PENDIENTE_VALIDACION]: 'Pendiente de validación',
  [EstadoEntidad.RECHAZADA]: 'Rechazada',
  [EstadoEntidad.SUSPENDIDA]: 'Suspendida'
};

export function estadoLabelOf(estado: EstadoEntidad): string {
  return ENTIDAD_ESTADO_LABEL[estado] ?? estado;
}

export function estadoSeverityOf(estado: EstadoEntidad): EstadoEntidadSeverity {
  return ENTIDAD_ESTADO_SEVERITY[estado] ?? 'secondary';
}