import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TextareaModule } from 'primeng/textarea';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { TicketService } from '@services/tickets/ticket.service';
import { Ticket, TicketState } from '@models/tickets/ticket.model';

@Component({
  selector: 'app-admin-tickets',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TextareaModule,
    InputTextModule,
    ButtonModule,
    TableModule,
    SelectModule,
    ToastModule,
    DialogModule,
    TagModule
  ],
  providers: [MessageService],
  templateUrl: './gestion-tickets.component.html'
})
export class GestionTicketsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly messageService = inject(MessageService);

  readonly tickets = signal<Ticket[]>([]);
  readonly loading = signal(false);
  readonly selectedTicket = signal<Ticket | null>(null);
  readonly detailVisible = signal(false);
  readonly sending = signal(false);

  readonly states = signal([
    { label: 'Abierto', value: 'ABIERTO' },
    { label: 'En Progreso', value: 'EN_PROGRESO' },
    { label: 'Resuelto', value: 'RESUELTO' },
    { label: 'Escalado', value: 'ESCALADO' },
    { label: 'Cerrado', value: 'CERRADO' }
  ]);

  replyForm!: FormGroup;

  ngOnInit() {
    this.replyForm = this.fb.group({
      message: ['', Validators.required],
      state: ['']
    });
    this.loadTickets();
  }

  loadTickets() {
    this.loading.set(true);
    this.ticketService.getAllTickets().subscribe({
      next: (tickets) => {
        this.tickets.set(tickets);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar los tickets' });
      }
    });
  }

  openDetail(ticket: Ticket) {
    this.selectedTicket.set(ticket);
    this.replyForm.reset();
    this.detailVisible.set(true);
  }

  sendReply() {
    const t = this.selectedTicket();
    if (!t || this.replyForm.invalid) return;

    const payload: any = {};
    const { message, state } = this.replyForm.value;
    if (message) payload.message = message;
    if (state) payload.state = state;

    if (!Object.keys(payload).length) return;

    this.sending.set(true);
    this.ticketService.respondTicket(t.id, payload).subscribe({
      next: (updated) => {
        this.sending.set(false);
        this.selectedTicket.set(updated);
        this.replyForm.reset();
        this.loadTickets();
        this.messageService.add({ severity: 'success', summary: 'Actualizado', detail: `Ticket ${updated.trackingNumber} actualizado` });
      },
      error: () => {
        this.sending.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el ticket' });
      }
    });
  }

  resolveTicket() {
    this.replyForm.patchValue({ state: 'RESUELTO' });
    this.sendReply();
  }

  stateSeverity(state: TicketState): 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast' {
    switch (state) {
      case 'ABIERTO': return 'info';
      case 'EN_PROGRESO': return 'warn';
      case 'RESUELTO': return 'success';
      case 'CERRADO': return 'secondary';
      case 'ESCALADO': return 'danger';
      default: return 'secondary';
    }
  }

  prioritySeverity(priority: string): 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast' {
    switch (priority) {
      case 'ALTA': return 'danger';
      case 'MEDIA': return 'warn';
      default: return 'secondary';
    }
  }

  stateLabel(state: TicketState): string {
    switch (state) {
      case 'ABIERTO': return 'Abierto';
      case 'EN_PROGRESO': return 'En Progreso';
      case 'RESUELTO': return 'Resuelto';
      case 'CERRADO': return 'Cerrado';
      case 'ESCALADO': return 'Escalado';
      default: return state;
    }
  }

  satisfactionLabel(value: string): string {
    switch (value) {
      case 'SATISFECHO': return 'Satisfecho';
      case 'INSATISFECHO': return 'Insatisfecho';
      default: return 'Sin respuesta';
    }
  }

  formatDate(iso?: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
