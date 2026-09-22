import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { NavbarInstitucionalComponent } from '@shared/components/navbar-institucional/navbar-institucional.component';
import { PrivacyModalComponent } from '@shared/components/privacy-modal/privacy-modal.component';
import { ChatWidgetComponent } from '@shared/components/chat-widget/chat-widget.component';
import { PrivacyService } from '@services/privacidad/privacy.service';
import { DialogService } from 'primeng/dynamicdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-estudiante-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    ToastModule,
    ConfirmDialogModule,
    NavbarInstitucionalComponent,
    PrivacyModalComponent,
    ChatWidgetComponent,
  ],
  providers: [DialogService, MessageService, ConfirmationService],
  templateUrl: './estudiante-shell.component.html',
})
export class EstudianteShellComponent implements OnInit {
  private readonly privacyService = inject(PrivacyService);
  private readonly destroyRef = inject(DestroyRef);

  readonly necesitaAceptarPrivacidad = signal(false);

  ngOnInit(): void {
    this.privacyService.necesitaReaceptacion()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (necesita) => this.necesitaAceptarPrivacidad.set(necesita),
        error: (err) => console.error('Error verificando privacidad:', err)
      });
  }
}