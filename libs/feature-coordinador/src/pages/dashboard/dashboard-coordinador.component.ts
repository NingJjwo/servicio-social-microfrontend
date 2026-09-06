import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { NavbarCoordinadorComponent } from '../../components/navbar-coordinador/navbar-coordinador.component';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ChatWidgetComponent } from '@shared/components/chat-widget/chat-widget.component';

@Component({
  selector: 'app-dashboard-coordinador',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarCoordinadorComponent, ToastModule, RouterModule, ChatWidgetComponent],
  providers: [MessageService],
  templateUrl: './dashboard-coordinador.component.html',
  styles: [`:host { display: block; }`]
})
export class DashboardCoordinadorComponent { }
