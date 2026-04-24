import { Component, OnInit, inject, signal, computed, OnDestroy } from '@angular/core';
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
import { Postulacion } from '@models/postulacion.model';
import { PostulacionService } from '@services/postulacion.service';
import { AuthService } from 'feature-auth';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ModalInscripcionComponent } from '../modals/modal-inscripcion/modal-inscripcion.component';
import { environment } from '@env/environment.development';
import { firstValueFrom } from 'rxjs';

export interface FilteredOffer extends OfertaEntidad {
  isActive: boolean;
  userPostulacion: Postulacion | undefined;
  isAcceptedHere: boolean;
  dominantColor: string;
  brandColor: string;
}

@Component({
  selector: 'app-catalogo-entidades',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule, ButtonModule, CardModule, BadgeModule, TagModule, NavbarEstudianteComponent, DynamicDialogModule, ToastModule],
  providers: [DialogService, MessageService],
  templateUrl: './catalogo-entidades.component.html',
  styleUrl: './catalogo-entidades.component.scss'
})
export class CatalogoEntidadesComponent implements OnInit, OnDestroy {
  private readonly ofertaService = inject(OfertaEntidadService);
  private readonly deptoService = inject(DepartamentoService);
  private readonly municipioService = inject(MunicipioService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly authService = inject(AuthService);
  private readonly backendUrl = environment.apiUrl.replace('/api', '');

  private generatedUrls: string[] = [];

  // Signals for data
  readonly offers = signal<OfertaEntidad[]>([]);
  readonly departments = signal<Departamento[]>([]);
  readonly municipalities = signal<Municipio[]>([]);
  readonly studentPostulations = signal<Postulacion[]>([]);

  // Selection signals
  readonly selectedDepartment = signal<Departamento | null>(null);
  readonly selectedMunicipio = signal<Municipio | null>(null);

  // Computed signals for filtering and state
  readonly isUserAcceptedInAny = computed(() =>
    this.studentPostulations().some(p => p.estado === true)
  );

  readonly filteredOffers = computed<FilteredOffer[]>(() => {
    const postulations = this.studentPostulations();

    const list: FilteredOffer[] = this.offers().map(o => {
      const userPostulacion = postulations.find(p => p.idOfertaEntSs === o.id);
      return {
        ...o,
        isActive: new Date(o.fechaFin) > new Date(),
        userPostulacion: userPostulacion,
        isAcceptedHere: userPostulacion?.estado === true,
        dominantColor: (o as any).dominantColor || 'linear-gradient(to bottom right, var(--p-primary-entidad-600), var(--p-primary-entidad-500))',
        brandColor: (o as any).brandColor || 'var(--p-primary-entidad-600)'
      } as FilteredOffer;
    });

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
    this.ofertaService.getAll().subscribe(data => {
      this.processOfferColors(data);
    });
    this.deptoService.getAll().subscribe(data => this.departments.set(data));
    this.cargarPostulaciones();
  }

  private async processOfferColors(offers: OfertaEntidad[]) {
    const updatedOffers = await Promise.all(offers.map(async (o) => {
      let authLogoUrl = '';

      if (o.imageUrl) {
        const fullUrl = o.imageUrl.startsWith('http') ? o.imageUrl : `${this.backendUrl}${o.imageUrl}`;
        try {
          // Fetch the image with auth headers via our new service method
          authLogoUrl = await firstValueFrom(this.authService.getAuthenticatedImage(fullUrl));
          this.generatedUrls.push(authLogoUrl);
        } catch (error) {
          console.error(`Error fetching authenticated image for offer ${o.id}:`, error);
          authLogoUrl = '';
        }
      }

      const colors = await this.extractDominantColor(authLogoUrl);

      return {
        ...o,
        imageUrl: authLogoUrl,
        dominantColor: colors?.gradient || null,
        brandColor: colors?.base || null
      };
    }));

    this.offers.set(updatedOffers as any);
  }

  ngOnDestroy() {
    this.generatedUrls.forEach(url => URL.revokeObjectURL(url));
  }

  private extractDominantColor(url: string): Promise<any> {
    const fallback = 'linear-gradient(to bottom right, var(--p-primary-entidad-600), var(--p-primary-entidad-500))';
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(fallback);

        canvas.width = 10;
        canvas.height = 10;
        ctx.drawImage(img, 0, 0, 10, 10);

        const data = ctx.getImageData(0, 0, 10, 10).data;
        let r = 0, g = 0, b = 0, count = 0;

        for (let i = 0; i < data.length; i += 4) {
          if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
        }

        if (count === 0) return resolve(fallback);

        r = Math.floor(r / count);
        g = Math.floor(g / count);
        b = Math.floor(b / count);

        const color = `rgb(${r}, ${g}, ${b})`;
        const darker = `rgb(${Math.max(0, r - 30)}, ${Math.max(0, g - 30)}, ${Math.max(0, b - 30)})`;

        resolve({
          base: color,
          gradient: `linear-gradient(to bottom right, ${color}, ${darker})`
        } as any);
      };
      img.onerror = () => resolve(null as any);
      img.src = url;
    });
  }

  private cargarPostulaciones() {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as any)?.['ss-id'];
    if (ssId) {
      this.postulacionService.getByEstudiante(ssId).subscribe({
        next: (data) => this.studentPostulations.set(data),
        error: (err) => console.error('Error fetching student postulations:', err)
      });
    }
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

  openInscripcionModal(offer: any) {
    const ref = this.dialogService.open(ModalInscripcionComponent, {
      header: 'Detalles de la Oferta',
      width: '500px',
      height: 'auto',
      contentStyle: { overflow: 'hidden', padding: '0' },
      baseZIndex: 10000,
      data: {
        offer: offer,
        userPostulacion: offer.userPostulacion,
        isUserAcceptedInAny: this.isUserAcceptedInAny(),
        dominantColor: offer.dominantColor,
        brandColor: offer.brandColor
      },
      breakpoints: {
        '960px': '75vw',
        '640px': '90vw'
      },
      styleClass: 'custom-modal-inscription' // Optional for future styling if needed
    });

    if (ref) {
      ref.onClose.subscribe((refresh: boolean) => {
        if (refresh) {
          this.cargarPostulaciones();
        }
      });
    }
  }
}
