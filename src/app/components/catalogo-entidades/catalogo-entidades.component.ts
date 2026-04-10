import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarEstudianteComponent } from '../navbar/navbar-estudiante/navbar-estudiante.component';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { BadgeModule } from 'primeng/badge';
import { TagModule } from 'primeng/tag';
import { OfertaEntidadService } from '@services/oferta-entidad.service';
import { DepartamentoService } from '@services/departamento.service';
import { MunicipioService } from '@services/municipio.service';
import { OfertaEntidad } from '@models/oferta-entidad.model';
import { Departamento, Municipio } from '@models/ubicacion.model';

@Component({
  selector: 'app-catalogo-entidades',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule, ButtonModule, CardModule, BadgeModule, TagModule, NavbarEstudianteComponent],
  templateUrl: './catalogo-entidades.component.html',
  styleUrl: './catalogo-entidades.component.scss'
})
export class CatalogoEntidadesComponent implements OnInit {
  private readonly ofertaService = inject(OfertaEntidadService);
  private readonly deptoService = inject(DepartamentoService);
  private readonly municipioService = inject(MunicipioService);

  // Signals for data
  readonly offers = signal<OfertaEntidad[]>([]);
  readonly departments = signal<Departamento[]>([]);
  readonly municipalities = signal<Municipio[]>([]);

  // Selection signals
  readonly selectedDepartment = signal<Departamento | null>(null);
  readonly selectedMunicipio = signal<Municipio | null>(null);

  // Computed signals for filtering
  readonly filteredOffers = computed(() => {
    const list = this.offers().map(o => ({
      ...o,
      isActive: new Date(o.fechaFin) > new Date(),
      banner: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop',
      logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'
    }));

    const depto = this.selectedDepartment();
    const muni = this.selectedMunicipio();

    let filtered = [...list];

    if (depto) {
      filtered = filtered.filter(o => o.departamento === depto.nombre);
    }

    if (muni) {
      filtered = filtered.filter(o => o.municipio === muni.nombre);
    }

    return filtered;
  });

  ngOnInit() {
    this.ofertaService.getAll().subscribe(data => this.offers.set(data));
    this.deptoService.getAll().subscribe(data => this.departments.set(data));
  }

  onDepartmentChange(event: any) {
    const depto = event.value as Departamento;
    this.selectedDepartment.set(depto);
    this.selectedMunicipio.set(null); // Reset

    if (depto && depto.id) {
      this.municipioService.getAllByDepartamento(depto.id).subscribe({
        next: (data) => this.municipalities.set(data),
        error: (err) => console.error('Error fetching municipios:', err)
      });
    } else {
      this.municipalities.set([]);
    }
  }

  onMunicipioChange(event: any) {
    this.selectedMunicipio.set(event.value as Municipio);
  }
}
