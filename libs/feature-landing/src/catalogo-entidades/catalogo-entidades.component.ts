import { Component, OnInit, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { BadgeModule } from 'primeng/badge';
import { TagModule } from 'primeng/tag';

import { DepartamentoService } from '@services/ubicacion/departamento.service';
import { MunicipioService } from '@services/ubicacion/municipio.service';

import { Departamento, Municipio } from '@models/ubicacion/ubicacion.model';

import { AuthService } from 'shared-auth';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ModalInscripcionComponent } from '@shared/components/modal-inscripcion/modal-inscripcion.component';
import { NavbarInstitucionalComponent } from '@shared/components/navbar-institucional/navbar-institucional.component';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';
import { OfertaEntidadService } from '@services/ofertas/oferta-entidad.service';
import { OfertaEntidad } from '@models/ofertas/oferta-entidad.model';
import { PostulacionService } from '@services/postulaciones/postulacion.service';
import { Postulacion } from '@models/postulaciones/postulacion.model';
import { extractDominantColor } from '../utils/color-extractor.util';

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
  imports: [
    CommonModule,
    FormsModule,
    SelectModule,
    ButtonModule,
    CardModule,
    BadgeModule,
    TagModule,
    DynamicDialogModule,
    ToastModule,
    NavbarInstitucionalComponent
  ],
  providers: [DialogService, MessageService],
  templateUrl: './catalogo-entidades.component.html',
})
export class CatalogoEntidadesComponent implements OnInit {
  private readonly ofertaService = inject(OfertaEntidadService);
  private readonly deptoService = inject(DepartamentoService);
  private readonly municipioService = inject(MunicipioService);
  private readonly dialogService = inject(DialogService);
  private readonly messageService = inject(MessageService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly backendUrl = environment.apiUrl.replace('/api', '');

  private generatedUrls: string[] = [];

  readonly offers = signal<OfertaEntidad[]>([]);
  readonly departments = signal<Departamento[]>([]);
  readonly municipalities = signal<Municipio[]>([]);
  readonly studentPostulations = signal<Postulacion[]>([]);

  readonly selectedDepartment = signal<Departamento | null>(null);
  readonly selectedMunicipio = signal<Municipio | null>(null);

  readonly isUserAcceptedInAny = computed(() =>
    this.studentPostulations().some(p => p.estado === true)
  );

  readonly filteredOffers = computed<FilteredOffer[]>(() => {
    const mapped = this.offers().map(o => this.mapToFilteredOffer(o));
    return this.applyLocationFilters(mapped);
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.generatedUrls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  ngOnInit() {
    this.cargarOfertas();
    this.cargarDepartamentos();
    this.cargarPostulaciones();
  }

  private cargarOfertas(): void {
    this.ofertaService.getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => this.processOfferColors(data));
  }

  private cargarDepartamentos(): void {
    this.deptoService.getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => this.departments.set(data));
  }

  private cargarPostulaciones(): void {
    const tokenPayload = this.authService.currentUser();
    const ssId = (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | undefined;
    if (!ssId) return;

    this.postulacionService.getByEstudiante(ssId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.studentPostulations.set(data),
        error: (err) => console.error('Error fetching student postulations:', err)
      });
  }

  private async processOfferColors(offers: OfertaEntidad[]): Promise<void> {
    const updatedOffers = await Promise.all(offers.map(async (o) => {
      const authLogoUrl = await this.fetchAuthenticatedImage(o);
      const colors = await extractDominantColor(authLogoUrl);

      return {
        ...o,
        imageUrl: authLogoUrl,
        dominantColor: colors?.gradient,
        brandColor: colors?.base
      };
    }));

    this.offers.set(updatedOffers);
  }

  private async fetchAuthenticatedImage(offer: OfertaEntidad): Promise<string> {
    if (!offer.imageUrl) return '';

    const fullUrl = offer.imageUrl.startsWith('http') ? offer.imageUrl : `${this.backendUrl}${offer.imageUrl}`;
    try {
      const authLogoUrl = await firstValueFrom(this.authService.getAuthenticatedImage(fullUrl));
      this.generatedUrls.push(authLogoUrl);
      return authLogoUrl;
    } catch (error) {
      console.error(`Error fetching authenticated image for offer ${offer.id}:`, error);
      return '';
    }
  }

  private mapToFilteredOffer(o: OfertaEntidad): FilteredOffer {
    const postulations = this.studentPostulations();
    const userPostulacion = postulations.find(p => p.idOfertaEntSs === o.id);
    const offerWithColors = o as unknown as Record<string, unknown>;

    return {
      ...o,
      isActive: new Date(o.fechaFin) > new Date(),
      userPostulacion,
      isAcceptedHere: userPostulacion?.estado === true,
      dominantColor: (offerWithColors['dominantColor'] as string) || 'linear-gradient(to bottom right, var(--p-primary-entidad-600), var(--p-primary-entidad-500))',
      brandColor: (offerWithColors['brandColor'] as string) || 'var(--p-primary-entidad-600)'
    };
  }

  private applyLocationFilters(offers: FilteredOffer[]): FilteredOffer[] {
    let filtered = [...offers];
    const depto = this.selectedDepartment();
    const muni = this.selectedMunicipio();

    if (depto) {
      filtered = filtered.filter(o => o.departamento === depto.nombre);
    }
    if (muni) {
      filtered = filtered.filter(o => o.municipio === muni.nombre);
    }

    return filtered;
  }

  onDepartmentChange(event: { value: Departamento }): void {
    const depto = event.value;
    this.selectedDepartment.set(depto);
    this.selectedMunicipio.set(null);

    if (depto?.id) {
      this.cargarMunicipios(depto.id);
    } else {
      this.municipalities.set([]);
    }
  }

  private cargarMunicipios(departamentoId: string): void {
    this.municipioService.getAllByDepartamento(departamentoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.municipalities.set(data),
        error: (err) => console.error('Error fetching municipios:', err)
      });
  }

  onMunicipioChange(event: { value: Municipio }): void {
    this.selectedMunicipio.set(event.value);
  }

  openInscripcionModal(offer: FilteredOffer): void {
    const estudianteId = this.getEstudianteId();
    const ref = this.dialogService.open(ModalInscripcionComponent, {
      header: 'Detalles de la Oferta',
      width: '500px',
      height: 'auto',
      contentStyle: { overflow: 'hidden', padding: '0' },
      baseZIndex: 10000,
      data: this.buildModalData(offer, estudianteId),
      breakpoints: {
        '960px': '75vw',
        '640px': '90vw'
      },
      styleClass: 'custom-modal-inscription'
    });

    ref?.onClose
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((refresh: boolean) => {
        if (refresh) this.cargarPostulaciones();
      });
  }

  private getEstudianteId(): string | null {
    const tokenPayload = this.authService.currentUser();
    return (tokenPayload as Record<string, unknown>)?.['ss-id'] as string | null;
  }

  private buildModalData(offer: FilteredOffer, estudianteId: string | null): Record<string, unknown> {
    return {
      offer,
      userPostulacion: offer.userPostulacion,
      isUserAcceptedInAny: this.isUserAcceptedInAny(),
      dominantColor: offer.dominantColor,
      brandColor: offer.brandColor,
      estudianteId,
      submit: (ofertaId: string, estudianteIdParam: string) =>
        this.postulacionService.postular({ idEstudiante: estudianteIdParam, idOfertaEntSs: ofertaId }),
    };
  }
}
