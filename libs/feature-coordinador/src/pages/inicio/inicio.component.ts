import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { CoordinadorService } from '../../services/coordinador.service';
import { DashboardResumen, DashboardEstadisticas } from '../../models/coordinador.model';
import { exportarReporteSeguimiento } from '../../utils/seguimiento-report.util';
import { downloadBlob, stampedFilename } from '@shared/utils/file.util';
import { ChartModule } from 'primeng/chart';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-dashboard-inicio',
  standalone: true,
  imports: [
    CommonModule,
    ChartModule,
    ButtonModule,
    TooltipModule,
    SkeletonModule,
    ToastModule
  ],
  providers: [MessageService],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.scss'
})
export class InicioComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly messageService = inject(MessageService);

  readonly resumen = signal<DashboardResumen | null>(null);
  readonly estadisticas = signal<DashboardEstadisticas | null>(null);
  readonly loadingResumen = signal(true);
  readonly loadingEstadisticas = signal(true);

  readonly pctCompletados = computed(() => {
    const r = this.resumen();
    if (!r || r.totalEstudiantes === 0) return 0;
    return Math.round((r.completados / r.totalEstudiantes) * 100);
  });

  readonly pctEnProceso = computed(() => {
    const r = this.resumen();
    if (!r || r.totalEstudiantes === 0) return 0;
    return Math.round((r.enProceso / r.totalEstudiantes) * 100);
  });

  readonly pctSinIniciar = computed(() => {
    const r = this.resumen();
    if (!r || r.totalEstudiantes === 0) return 0;
    return Math.round((r.sinIniciar / r.totalEstudiantes) * 100);
  });

  readonly pctRegistrados = computed(() => {
    const r = this.resumen();
    return r && r.totalEstudiantes > 0 ? 100 : 0;
  });

  readonly donutData = computed(() => {
    const res = this.resumen();
    if (!res || res.totalEstudiantes === 0) return null;
    return {
      labels: ['Completados', 'En Proceso', 'Sin Iniciar'],
      datasets: [{
        data: [res.completados, res.enProceso, res.sinIniciar],
        backgroundColor: ['#10b981', '#8b5cf6', '#f59e0b'],
        hoverBackgroundColor: ['#059669', '#7c3aed', '#d97706'],
        borderWidth: 3,
        borderColor: '#ffffff',
        hoverBorderColor: '#ffffff',
        cutout: '72%'
      }]
    };
  });

  readonly barData = computed(() => {
    const stats = this.estadisticas();
    if (!stats || !stats.evolucionMensual || stats.evolucionMensual.length === 0) return null;
    return {
      labels: stats.evolucionMensual.map(m => m.mes),
      datasets: [{
        label: 'Horas Validadas',
        data: stats.evolucionMensual.map(m => m.horas),
        backgroundColor: (context: any) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return '#8b5cf6';
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, '#8b5cf6');
          gradient.addColorStop(1, '#c4b5fd');
          return gradient;
        },
        borderRadius: { topLeft: 10, topRight: 10 },
        borderSkipped: false,
        barThickness: 40,
        hoverBackgroundColor: '#7c3aed'
      }]
    };
  });

  readonly gradoData = computed(() => {
    const stats = this.estadisticas();
    if (!stats || !stats.cumplimientoPorGrado || stats.cumplimientoPorGrado.length === 0) return null;
    return stats.cumplimientoPorGrado;
  });

  readonly barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e1b4b',
        titleColor: '#e9d5ff',
        bodyColor: '#ffffff',
        padding: 12,
        cornerRadius: 12,
        callbacks: {
          label: (ctx: any) => ` ${ctx.parsed.y} horas`
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#94a3b8', font: { weight: '700', size: 11 } },
        border: { display: false }
      },
      y: {
        grid: { color: '#f1f5f9', drawBorder: false },
        ticks: { color: '#94a3b8', font: { weight: '700', size: 11 } },
        border: { display: false },
        beginAtZero: true
      }
    }
  };

  readonly donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e1b4b',
        titleColor: '#e9d5ff',
        bodyColor: '#ffffff',
        padding: 12,
        cornerRadius: 12
      }
    },
    animation: {
      animateScale: true,
      animateRotate: true
    }
  };

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos() {
    this.coordinadorService.getResumen().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (res) => { this.resumen.set(res); this.loadingResumen.set(false); },
      error: () => this.loadingResumen.set(false)
    });
    this.coordinadorService.getEstadisticas().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (stats) => { this.estadisticas.set(stats); this.loadingEstadisticas.set(false); },
      error: () => this.loadingEstadisticas.set(false)
    });
  }

  exportarExcel() {
    this.coordinadorService.getReporteExcel().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (blob) => downloadBlob(blob, stampedFilename('Reporte_SSO', 'xlsx')),
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo generar el reporte de Excel' })
    });
  }

  exportarPdf() {
    this.coordinadorService.getSeguimiento().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (data) => exportarReporteSeguimiento(data),
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo generar el reporte en PDF' })
    });
  }
}