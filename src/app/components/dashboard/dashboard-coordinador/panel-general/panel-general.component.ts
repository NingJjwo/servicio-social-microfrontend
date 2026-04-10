import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-panel-general',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex flex-col items-center justify-center min-h-[400px] p-8 animate-in fade-in zoom-in duration-700">
      <div class="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-6 border border-slate-200 shadow-inner">
        <i class="pi pi-th-large text-3xl text-slate-300"></i>
      </div>
      <h2 class="text-3xl font-black text-slate-800 tracking-tight mb-2">Panel General</h2>
      <p class="text-slate-400 font-medium text-lg">panel general works</p>
      
      <div class="mt-8 px-6 py-2 bg-purple-50 text-purple-600 rounded-full text-xs font-bold uppercase tracking-widest border border-purple-100">
        Módulo en Desarrollo
      </div>
    </div>
  `
})
export class PanelGeneralComponent {}
