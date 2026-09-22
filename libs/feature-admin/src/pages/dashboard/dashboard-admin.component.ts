import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { NavbarAdminComponent } from '../../components/navbar-admin/navbar-admin.component';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-dashboard-admin',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarAdminComponent, ToastModule],
  providers: [MessageService],
  templateUrl: './dashboard-admin.component.html'
})
export class DashboardAdminComponent { }
