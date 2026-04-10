import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-dashboard-entidades',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './entidades.component.html',
  styleUrl: './entidades.component.scss'
})
export class EntidadesComponent {
  readonly entidades = signal<any[]>([]);
}
