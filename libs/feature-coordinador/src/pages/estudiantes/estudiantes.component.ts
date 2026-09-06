import { Component, OnInit, inject, signal, viewChild, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoordinadorService } from '../../services/coordinador.service';
import { GradoService } from '../../services/grado.service';

import { SeguimientoEstudiante } from '../../models/coordinador.model';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ProgressBarModule } from 'primeng/progressbar';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { DetalleEstudianteComponent } from '../../components/detalle-estudiante/detalle-estudiante.component';
import { CertificadoService } from '@services/certificados/certificado.service';

@Component({
  selector: 'app-dashboard-estudiantes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    TagModule,
    ProgressBarModule,
    ButtonModule,
    SelectModule,
    InputTextModule,
    IconFieldModule,
    InputIconModule,
    TooltipModule,
    DetalleEstudianteComponent
  ],
  templateUrl: './estudiantes.component.html',
  styleUrl: './estudiantes.component.scss'
})
export class EstudiantesComponent implements OnInit {
  private readonly coordinadorService = inject(CoordinadorService);
  private readonly gradoService = inject(GradoService);
  private readonly certificadoService = inject(CertificadoService);
  private readonly detalleModal = viewChild.required<DetalleEstudianteComponent>('detalleModal');

  readonly estudiantes = signal<SeguimientoEstudiante[]>([]);
  readonly loading = signal(false);
  
  readonly gradoSeleccionado = signal<string | null>(null);
  readonly busqueda = signal<string>('');
  readonly gradosRaw = signal<{ label: string, value: string | null }[]>([]);

  readonly grados = computed(() => {
    const raw = this.gradosRaw();
    if (raw.length === 0) return [];
    return [{ label: 'Todos los grados', value: null }, ...raw];
  });

  ngOnInit(): void {
    this.loadGrados();
    this.actualizarTabla();
  }

  loadGrados() {
    this.gradoService.getGrados().subscribe({
      next: (data) => {
        const mapped = data.map(g => ({ label: g.nombre, value: g.nombre }));
        this.gradosRaw.set(mapped);
      }
    });
  }

  actualizarTabla() {
    this.loading.set(true);
    this.coordinadorService.getSeguimiento(this.gradoSeleccionado() || undefined, this.busqueda()).subscribe({
      next: (data) => {
        this.estudiantes.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  getSeverity(estado: string): 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast' {
    switch (estado.toLowerCase()) {
      case 'finalizado': return 'success';
      case 'en proceso': return 'info';
      case 'iniciado': return 'warn';
      case 'alerta': return 'danger';
      default: return 'secondary';
    }
  }

  verBitacora(id: string) {
    this.detalleModal().open(id);
  }

  validarCertificado(idEstudiante: string) {
    if (confirm('¿Está seguro de que desea validar el certificado y finalizar el servicio social de este estudiante?')) {
      this.certificadoService.validarCertificado(idEstudiante).subscribe({
        next: () => {
          this.actualizarTabla();
        },
        error: (err) => console.error('Error validando certificado:', err)
      });
    }
  }
}
