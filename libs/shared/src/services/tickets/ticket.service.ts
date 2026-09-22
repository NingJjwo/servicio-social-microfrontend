import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';
import { Ticket, CreateTicketRequest, RespondTicketRequest } from '../../models/tickets/ticket.model';

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private readonly base = `${environment.apiUrl}/tickets`;
  private readonly http = inject(HttpClient);

  getMyTickets(): Observable<Ticket[]> {
    return this.http.get<Ticket[]>(`${this.base}/mios`);
  }

  getAllTickets(): Observable<Ticket[]> {
    return this.http.get<Ticket[]>(this.base);
  }

  createTicket(payload: CreateTicketRequest): Observable<Ticket> {
    return this.http.post<Ticket>(this.base, payload);
  }

  getTicket(id: string): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.base}/${id}`);
  }

  getTicketByTrackingNumber(number: string): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.base}/numero/${number}`);
  }

  respondTicket(id: string, payload: RespondTicketRequest): Observable<Ticket> {
    return this.http.put<Ticket>(`${this.base}/${id}`, payload);
  }
}
