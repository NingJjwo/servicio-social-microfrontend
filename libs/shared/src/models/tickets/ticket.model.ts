export interface TicketInteraction {
  id: string;
  authorId: string;
  authorName: string;
  message: string;
  type: string;
  isSystem: boolean;
  createdAt: string;
}

export type TicketPriority = 'BAJA' | 'MEDIA' | 'ALTA';
export type TicketState = 'ABIERTO' | 'EN_PROGRESO' | 'RESUELTO' | 'CERRADO' | 'ESCALADO';
export type TicketSatisfaction = 'SIN_RESPONDER' | 'SATISFECHO' | 'INSATISFECHO';

export interface Ticket {
  id: string;
  trackingNumber: string;
  problemType: string;
  description: string;
  evidence?: string;
  priority: TicketPriority;
  state: TicketState;
  reporterId: string;
  reporterName: string;
  assigneeId?: string | null;
  assigneeName?: string | null;
  estimatedResponseTime?: string;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  closeDeadline?: string;
  satisfaction: TicketSatisfaction;
  escalatedToAdmin: boolean;
  interactions: TicketInteraction[];
}

export interface CreateTicketRequest {
  problemType: string;
  description: string;
  evidence?: string;
  priority: TicketPriority;
}

export interface RespondTicketRequest {
  message?: string;
  state?: TicketState;
  assigneeId?: string;
  satisfaction?: TicketSatisfaction;
}