import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { NavbarEntidadComponent } from '../../components/navbar-entidad/navbar-entidad.component';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ChatWidgetComponent } from '@shared/components/chat-widget/chat-widget.component';

@Component({
  selector: 'app-dashboard-entidad',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarEntidadComponent, ToastModule, RouterModule, ChatWidgetComponent],
  providers: [MessageService],
  templateUrl: './dashboard-entidad.component.html'
})
export class DashboardEntidadComponent { }
