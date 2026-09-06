export interface CertificadoEstado {
  habilitado: boolean;
  porcentaje: number;
  horasValidadas: number;
  horasRequeridas: number;
  mensaje: string;
}

export interface TrazabilidadCertificado {
  id: string;
  evento: string;
  fechaEvento: string;
  generadoPor: string;
  archivoNombre?: string;
}
