import { Injectable } from '@angular/core';
import { downloadBlob } from '../../utils/excel.helper';

export interface DescargableArchivo {
  descargar(blob: Blob, filename: string): void;
}

@Injectable({
  providedIn: 'root',
})
export class FileDownloadService implements DescargableArchivo {
  descargar(blob: Blob, filename: string): void {
    downloadBlob(blob, filename);
  }
}