import { TicketPriority, TicketState } from '@models/tickets/ticket.model';

export type BadgeSeverity = 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast';

export interface TicketStateConfig {
  label: string;
  value: TicketState;
}

export const TICKET_STATES_CONFIG: TicketStateConfig[] = [
  { label: 'Abierto', value: 'ABIERTO' },
  { label: 'En Progreso', value: 'EN_PROGRESO' },
  { label: 'Resuelto', value: 'RESUELTO' },
  { label: 'Escalado', value: 'ESCALADO' },
  { label: 'Cerrado', value: 'CERRADO' },
];

export const STATE_META_MAP: Record<string, { label: string; severity: BadgeSeverity }> = {
  ABIERTO: { label: 'Abierto', severity: 'info' },
  EN_PROGRESO: { label: 'En Progreso', severity: 'warn' },
  RESUELTO: { label: 'Resuelto', severity: 'success' },
  CERRADO: { label: 'Cerrado', severity: 'secondary' },
  ESCALADO: { label: 'Escalado', severity: 'danger' },
};

export const PRIORITY_META_MAP: Record<string, { severity: BadgeSeverity }> = {
  ALTA: { severity: 'danger' },
  MEDIA: { severity: 'warn' },
  BAJA: { severity: 'secondary' },
};

export const SATISFACTION_LABEL_MAP: Record<string, string> = {
  SATISFECHO: 'Satisfecho',
  INSATISFECHO: 'Insatisfecho',
  SIN_RESPONDER: 'Sin respuesta',
};

export function formatTicketDate(fecha?: string): string {
  if (!fecha) return '';
  return new Date(fecha).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getStateMeta(state: TicketState) {
  return STATE_META_MAP[state];
}

export function getPriorityMeta(priority: TicketPriority) {
  return PRIORITY_META_MAP[priority];
}