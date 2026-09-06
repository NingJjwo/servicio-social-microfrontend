import { Component, input, output, model } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-rechazo-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, TextareaModule, ButtonModule],
  templateUrl: './rechazo-modal.component.html'
})
export class RechazoModalComponent {
  isVisible = model<boolean>(false);
  title = input<string>('Confirmar Acción');
  description = input<string>('Por favor, indique el motivo para continuar.');
  placeholder = input<string>('Escriba aquí...');
  confirmLabel = input<string>('Confirmar');
  loading = input<boolean>(false);

  onConfirm = output<string>();
  onCancel = output<void>();

  reason = '';

  confirm() {
    if (this.reason.trim()) {
      this.onConfirm.emit(this.reason);
      this.isVisible.set(false);
      this.reason = '';
    }
  }

  cancel() {
    this.isVisible.set(false);
    this.onCancel.emit();
  }
}
