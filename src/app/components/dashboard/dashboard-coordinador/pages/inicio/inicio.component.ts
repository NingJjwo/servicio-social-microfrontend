import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoordinadorService } from '@services/coordinador.service';
import { DashboardResumen, DashboardEstadisticas } from '@models/coordinador.model';
import { ChartModule } from 'primeng/chart';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-dashboard-inicio',
  standalone: true,
  imports: [
    CommonModule,
    ChartModule,
    ButtonModule,
    TooltipModule,
    SkeletonModule
  ],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.scss'
})
export class InicioComponent implements OnInit {
  private readonly coordinadorService = inject(CoordinadorService);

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
    this.coordinadorService.getResumen().subscribe({
      next: (res) => { this.resumen.set(res); this.loadingResumen.set(false); },
      error: () => this.loadingResumen.set(false)
    });
    this.coordinadorService.getEstadisticas().subscribe({
      next: (stats) => { this.estadisticas.set(stats); this.loadingEstadisticas.set(false); },
      error: () => this.loadingEstadisticas.set(false)
    });
  }

  exportarExcel() {
    this.coordinadorService.getReporteExcel().subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Reporte_SSO_${new Date().toLocaleDateString('es-CO')}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }

  exportarPdf() {
    this.coordinadorService.getSeguimiento().subscribe(data => {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;

      const img = new Image();
      img.src = '/full-logo.png';
      img.onload = () => {
        // Logo and Header
        // Se aumenta el ancho (width) de 30 a 50 para que sea más alargado y no se vea achatado
        doc.addImage(img, 'PNG', 15, 10, 50, 30);
        
        doc.setFont('times', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(124, 58, 237); // Purple-600
        doc.text('Reporte de Seguimiento Estudiantil', 70, 28);
        
        doc.setFontSize(9);
        doc.setTextColor(150);
        doc.text(`Generado el: ${new Date().toLocaleString('es-CO')}`, pageWidth - 70, 20);
        
        // Summary row
        doc.setDrawColor(230);
        doc.line(15, 45, pageWidth - 15, 45);
        
        const tableData = data.map(est => [
          est.nombre,
          est.grado || '—',
          est.entidadNombre || 'Sin asignar',
          `${est.horasValidadas}/${est.horasTotales}`,
          est.estado
        ]);

        autoTable(doc, {
          startY: 55,
          head: [['Estudiante', 'Grado', 'Entidad', 'Progreso de Horas', 'Estado']],
          body: tableData,
          theme: 'striped',
          styles: {
            font: 'times'
          },
          headStyles: { 
            fillColor: [124, 58, 237], 
            textColor: [255, 255, 255],
            fontSize: 10,
            fontStyle: 'bold',
            halign: 'center'
          },
          bodyStyles: {
            fontSize: 9,
            cellPadding: 4
          },
          columnStyles: {
            3: { halign: 'center' },
            4: { halign: 'center' }
          },
          alternateRowStyles: { 
            fillColor: [250, 245, 255] 
          },
          margin: { top: 50 }
        });

        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFont('times', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(180);
        doc.text('Este documento es un reporte informativo generado por la plataforma ServiSocial.', 15, finalY);

        window.open(doc.output('bloburl'), '_blank');
      };
    });
  }
}
