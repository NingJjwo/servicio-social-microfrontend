import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, Location } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { TicketService } from '@services/tickets/ticket.service';
import { Ticket } from '@models/tickets/ticket.model';
import { AuthService } from 'shared-auth';
import { formatShortDate } from '@shared/utils';

@Component({
  selector: 'app-soporte',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    TextareaModule,
    ButtonModule,
    TableModule,
    SelectModule,
    ToastModule,
    DialogModule,
    TagModule,
    TooltipModule,
  ],
  providers: [MessageService],
  templateUrl: './soporte.component.html'
})
export class SoporteComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly messageService = inject(MessageService);
  private readonly authService = inject(AuthService);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);

  readonly myTickets = signal<Ticket[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly selectedTicket = signal<Ticket | null>(null);
  readonly detailVisible = signal(false);
  readonly justCreated = signal<Ticket | null>(null);
  readonly createdVisible = signal(false);
  readonly selectedPriority = signal('MEDIA');

  readonly formatShortDate = formatShortDate;

  readonly problemTypes = signal([
    { label: 'Problema Técnico', value: 'TECNICO' },
    { label: 'Duda Administrativa', value: 'ADMINISTRATIVO' },
    { label: 'Otro', value: 'OTRO' }
  ]);

  readonly priorities = signal([
    { label: 'Baja', value: 'BAJA' },
    { label: 'Media', value: 'MEDIA' },
    { label: 'Alta', value: 'ALTA' }
  ]);

  readonly userName = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return '';
    const name = (user as Record<string, unknown>)['name'] as string || (user as Record<string, unknown>)['preferred_username'] as string || '';
    return name;
  });

  readonly userInitials = computed(() => {
    const name = this.userName();
    if (!name) return '';
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  });

  readonly userRole = computed(() => {
    const roles = this.authService.getUserRoles();
    if (roles.includes('ESTUDIANTE')) return 'Estudiante';
    if (roles.includes('COORDINADOR')) return 'Coordinador';
    if (roles.includes('ENTIDAD')) return 'Entidad';
    if (roles.includes('ADMIN')) return 'Administrador';
    return 'Usuario';
  });

  readonly openTickets = computed(() =>
    this.myTickets().filter(t => t.state === 'ABIERTO' || t.state === 'EN_PROGRESO' || t.state === 'ESCALADO').length
  );

  readonly priorityButtons = computed(() =>
    this.priorities().map(p => ({
      ...p,
      className: this.getPriorityClass(p.value, this.selectedPriority()),
      iconClass: this.priorityIconMap[p.value] ?? 'pi pi-arrow-down'
    }))
  );

  reportForm!: FormGroup;

  ngOnInit() {
    this.reportForm = this.fb.group({
      problemType: ['', Validators.required],
      description: ['', [Validators.required]],
      evidence: [''],
      priority: ['MEDIA', Validators.required]
    });
    this.loadMyTickets();
  }

  loadMyTickets() {
    this.loading.set(true);
    this.ticketService.getMyTickets().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (tickets) => {
        this.myTickets.set(tickets);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.myTickets.set([]);
        const status: number | undefined = error?.status;
        if (status === undefined || status === 0 || status >= 500) {
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar tus tickets' });
        }
      }
    });
  }

  submitReport() {
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.ticketService.createTicket(this.reportForm.value).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (ticket) => {
        this.submitting.set(false);
        this.reportForm.reset({ priority: 'MEDIA' });
        this.selectedPriority.set('MEDIA');
        this.justCreated.set(ticket);
        this.createdVisible.set(true);
        this.loadMyTickets();
        this.messageService.add({
          severity: 'success',
          summary: 'Ticket creado',
          detail: `Tu número de seguimiento es ${ticket.trackingNumber}`
        });
      },
      error: () => {
        this.submitting.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear el ticket. Intenta de nuevo.' });
      }
    });
  }

  openDetail(ticket: Ticket) {
    this.selectedTicket.set(ticket);
    this.detailVisible.set(true);
  }

  closeCreated() {
    this.createdVisible.set(false);
    this.justCreated.set(null);
  }

  goBack() {
    this.location.back();
  }

  selectPriority(value: string) {
    this.selectedPriority.set(value);
    this.reportForm.patchValue({ priority: value });
  }

  readonly priorityIconMap: Record<string, string> = {
    'ALTA': 'pi pi-arrow-up',
    'MEDIA': 'pi pi-minus',
    'BAJA': 'pi pi-arrow-down'
  };

  readonly stateSeverityMap: Record<string, 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast'> = {
    'ABIERTO': 'info',
    'EN_PROGRESO': 'warn',
    'RESUELTO': 'success',
    'CERRADO': 'secondary',
    'ESCALADO': 'danger'
  };

  readonly prioritySeverityMap: Record<string, 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast'> = {
    'ALTA': 'danger',
    'MEDIA': 'warn',
    'BAJA': 'secondary'
  };

  readonly stateLabelMap: Record<string, string> = {
    'ABIERTO': 'Abierto',
    'EN_PROGRESO': 'En Progreso',
    'RESUELTO': 'Resuelto',
    'CERRADO': 'Cerrado',
    'ESCALADO': 'Escalado'
  };

  private getPriorityClass(value: string, selected: string): string {
    const isSelected = value === selected;
    const base = 'h-11 rounded-xl font-bold text-sm border-2 transition-all duration-150 flex items-center justify-center gap-1.5 ';
    if (!isSelected) return base + 'border-slate-100 text-slate-400 hover:border-slate-200 hover:text-slate-500';
    switch (value) {
      case 'ALTA':  return base + 'border-rose-300 bg-rose-50 text-rose-600 shadow-sm shadow-rose-100';
      case 'MEDIA': return base + 'border-amber-300 bg-amber-50 text-amber-600 shadow-sm shadow-amber-100';
      default:      return base + 'border-slate-300 bg-slate-50 text-slate-600 shadow-sm';
    }
  }
}
