import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NavbarCoordinadorComponent } from '../../navbar/navbar-coordinador/navbar-coordinador.component';
import { RouterOutlet } from '@angular/router';
import { NavbarCoordinadorComponent } from '../../navbar/navbar-coordinador/navbar-coordinador.component';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-dashboard-coordinador',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    NavbarCoordinadorComponent
  ],
  template: `
    <div class="min-h-screen bg-slate-50/70 relative">
      <div class="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-purple-100/20 blur-[140px] rounded-full translate-x-1/4 -translate-y-1/4"></div>
        <div class="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-100/20 blur-[120px] rounded-full -translate-x-1/4 translate-y-1/4"></div>
      </div>

      <app-navbar-coordinador class="sticky top-0 z-50 block"></app-navbar-coordinador>

      <main class="relative z-10 max-w-screen-2xl mx-auto px-6 py-8 lg:px-10 lg:py-10">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`:host { display: block; }`]
  imports: [CommonModule, RouterOutlet, NavbarCoordinadorComponent, ToastModule],
  providers: [MessageService],
  templateUrl: './dashboard-coordinador.component.html'
})
export class DashboardCoordinadorComponent {}
