export interface ErrorImportacion {
  fila: number;
  correo?: string;
  razon: string;
}

export interface EstudianteImportResultado {
  filasProcesadas: number;
  creados: number;
  omitidos: number;
  errores: ErrorImportacion[];
}
