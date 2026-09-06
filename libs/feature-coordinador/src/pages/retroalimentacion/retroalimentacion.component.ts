import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EvaluacionService } from '@services/evaluaciones/evaluacion.service';
import { ReporteAnonimo } from '@models/evaluaciones/evaluacion.model';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-retroalimentacion',
  standalone: true,
  imports: [
    CommonModule,
    ProgressBarModule,
    SkeletonModule,
    TooltipModule
  ],
  templateUrl: './retroalimentacion.component.html',
  styleUrl: './retroalimentacion.component.scss'
})
export class RetroalimentacionComponent implements OnInit {
  private readonly evaluacionService = inject(EvaluacionService);

  readonly reporte = signal<ReporteAnonimo | null>(null);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.cargarReporte();
  }

  cargarReporte(): void {
    this.loading.set(true);
    this.evaluacionService.getReporteAnonimo().subscribe({
      next: (resp) => {
        this.reporte.set(resp.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  getPercentage(value: number): number {
    return (value / 5) * 100;
  }
}
