export interface AdelantoHoras {
  id: string;
  cantidadHoras: number;
  actividadesRealizadas: string;
  justificacion: string;
  fechaRegistro: string;
  idEstudiante: string;
  nombreEstudiante: string;
  identificacionEstudiante: string;
  idRegistradoPor: string;
}

export interface AdelantoRequest {
  idEstudiante: string;
  cantidadHoras: number;
  actividadesRealizadas: string;
  justificacion: string;
}
