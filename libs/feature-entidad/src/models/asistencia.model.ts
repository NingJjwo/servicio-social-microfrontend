export type EstadoValidacion = 'PENDIENTE' | 'REGISTRADA';

export interface AsistenciaEstudiante {
  idEstudiante: string;
  nombres: string;
  apellidos: string;
  identificacion: string;
  asistencia: boolean;
  estadoValidation: EstadoValidacion;
}

export interface RegistrarAsistenciaRequest {
  idActividad: string;
  idEstudiantes: string[];
  asistencia: boolean;
}
