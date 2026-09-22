import { Component, inject, OnInit, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { PrivacyService, PoliticaPrivacidad } from '../../services/privacidad/privacy.service';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { CheckboxModule } from 'primeng/checkbox';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-privacy-modal',
  standalone: true,
  imports: [CommonModule, ButtonModule, DialogModule, CheckboxModule, FormsModule],
  template: `
    <p-dialog 
      [(visible)]="visible" 
      [modal]="true" 
      [closable]="false" 
      [draggable]="false" 
      [resizable]="false"
      [style]="{width: '600px'}"
      header="Actualización de Política de Privacidad">
      
      <div class="privacy-content p-4 bg-slate-50 rounded-lg border border-slate-100 mb-4 max-h-[400px] overflow-auto">
        <h3 class="text-lg font-bold mb-2 text-slate-800">Versión {{ politica()?.version }}</h3>
        <div class="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
          {{ politica()?.contenido }}
        </div>
      </div>

      <div class="flex items-center gap-3 mb-4">
        <p-checkbox [(ngModel)]="aceptado" [binary]="true" inputId="accept-privacy"></p-checkbox>
        <label for="accept-privacy" class="text-sm font-medium text-slate-700">
          He leído y acepto el tratamiento de mis datos personales según la Ley 1581 de 2012.
        </label>
      </div>

      <ng-template pTemplate="footer">
        <p-button 
          label="Confirmar y Continuar" 
          icon="pi pi-check" 
          [disabled]="!aceptado()" 
          (onClick)="aceptar()"
          styleClass="w-full !rounded-xl !py-3">
        </p-button>
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    .privacy-content::-webkit-scrollbar {
      width: 6px;
    }
    .privacy-content::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 10px;
    }
  `]
})
export class PrivacyModalComponent implements OnInit {
  private readonly privacyService = inject(PrivacyService);
  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  visible = true;
  aceptado = signal(false);
  politica = signal<PoliticaPrivacidad | null>(null);

  ngOnInit(): void {
    this.privacyService.getPoliticaActual().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => this.politica.set(p),
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar la política de privacidad.' })
    });
  }

  aceptar(): void {
    const p = this.politica();
    if (p) {
      this.privacyService.registrarConsentimiento({
        idPolitica: p.id,
        esMenor: false 
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.visible = false;
          window.location.reload(); 
        },
        error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Error al registrar consentimiento.' })
      });
    }
  }
}
