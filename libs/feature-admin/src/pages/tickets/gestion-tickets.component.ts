import { Component, inject, signal, computed, ChangeDetectionStrategy, DestroyRef } from '@angular/core';
import { takeUntilDestroyed, rxResource } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { tap } from 'rxjs';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { TextareaModule } from 'primeng/textarea';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { TicketService } from '@services/tickets/ticket.service';
import { Ticket, TicketState, RespondTicketRequest } from '@models/tickets/ticket.model';
import {
  TICKET_STATES_CONFIG,
  getStateMeta,
  getPriorityMeta,
  SATISFACTION_LABEL_MAP,
  formatTicketDate,
} from '../../utils/tickets.utils';

@Component({
  selector: 'app-admin-tickets',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TextareaModule,
    InputTextModule,
    ButtonModule,
    TableModule,
    SelectModule,
    DialogModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './gestion-tickets.component.html',
})
export class GestionTicketsComponent {
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ultimaActualizacion = signal<Date | null>(new Date());

  readonly ticketsResource = rxResource({
    stream: () => this.ticketService.getAllTickets().pipe(
      tap(() => this.ultimaActualizacion.set(new Date()))
    ),
  });

  readonly tickets = computed(() => this.ticketsResource.value() ?? []);
  readonly loading = this.ticketsResource.isLoading;

  readonly selectedTicket = signal<Ticket | null>(null);
  readonly detailVisible = signal(false);
  readonly sending = signal(false);

  readonly statesConfig = TICKET_STATES_CONFIG;
  readonly stateMeta = getStateMeta;
  readonly priorityMeta = getPriorityMeta;
  readonly satisfactionLabels = SATISFACTION_LABEL_MAP;
  readonly formatTicketDate = formatTicketDate;

  readonly replyForm = this.fb.nonNullable.group({
    message: [''],
    state: ['' as TicketState | ''],
  });

  openDetail(ticket: Ticket): void {
    this.selectedTicket.set(ticket);
    this.replyForm.reset();
    this.detailVisible.set(true);
  }

  cerrarDetalle(): void {
    this.detailVisible.set(false);
  }

  sendReply(): void {
    const ticket = this.selectedTicket();
    if (!ticket) return;

    const state = this.replyForm.controls.state.value;
    const message = this.mensajeIngresado();

    if (!message && !state) return;

    this.enviarRespuesta(ticket, this.buildPayload({ message, state: state || undefined }));
  }

  resolveTicket(): void {
    const ticket = this.selectedTicket();
    if (!ticket) return;

    this.enviarRespuesta(ticket, this.buildPayload({ message: this.mensajeIngresado(), state: 'RESUELTO' }));
  }

  private mensajeIngresado(): string {
    return this.replyForm.controls.message.value.trim();
  }

  private buildPayload({ message, state }: { message?: string; state?: TicketState }): RespondTicketRequest {
    return { ...(message ? { message } : {}), ...(state ? { state } : {}) };
  }

  private enviarRespuesta(ticket: Ticket, payload: RespondTicketRequest): void {
    this.sending.set(true);
    this.ticketService.respondTicket(ticket.id, payload).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => this.onRespuestaExitosa(updated, ticket.trackingNumber),
        error: () => this.onRespuestaError(),
      });
  }

  private onRespuestaExitosa(updated: Ticket, trackingNumber: string): void {
    this.sending.set(false);
    this.selectedTicket.set(updated);
    this.replyForm.reset();
    this.ticketsResource.reload();
    this.messageService.add({ severity: 'success', summary: 'Actualizado', detail: `Ticket ${trackingNumber} actualizado` });
  }

  private mostrarError(detail: string): void {
    this.messageService.add({ severity: 'error', summary: 'Error', detail });
  }
  private onRespuestaError(): void {
    this.sending.set(false);
    this.mostrarError('No se pudo actualizar el ticket');
  }
}