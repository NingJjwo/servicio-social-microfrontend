import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { NavbarCoordinadorComponent } from '../../navbar/navbar-coordinador/navbar-coordinador.component';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-dashboard-coordinador',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarCoordinadorComponent, ToastModule, RouterModule],
  providers: [MessageService],
  templateUrl: './dashboard-coordinador.component.html',
  styles: [`:host { display: block; }`]
})
export class DashboardCoordinadorComponent { }
