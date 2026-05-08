export interface EvaluacionEstudianteRequest {
  acompaniamiento: number;
  aprendizaje: number;
  logistica: number;
  comentario?: string;
}

export interface EvaluacionEntidadRequest {
  compromiso: number;
  puntualidad: number;
  desempenio: number;
  comentario?: string;
}

export type TipoEvaluador = 'ESTUDIANTE' | 'ENTIDAD';

export interface EvaluacionResumen {
  id: string;
  tipoEvaluador: TipoEvaluador;
  criterio1: number;
  criterio2: number;
  criterio3: number;
  comentario?: string;
  fechaRegistro: string;
}

export interface ReporteAnonimo {
  totalEvaluacionesEstudiante: number;
  promedioAcompaniamiento: number;
  promedioAprendizaje: number;
  promedioLogistica: number;

  totalEvaluacionesEntidad: number;
  promedioCompromiso: number;
  promedioPuntualidad: number;
  promedioDesempenio: number;
}
