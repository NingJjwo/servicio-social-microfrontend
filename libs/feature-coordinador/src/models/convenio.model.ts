export enum EstadoConvenio {
  ACTIVO = 'ACTIVO',
  POR_RENOVAR = 'POR_RENOVAR',
  VENCIDO = 'VENCIDO'
}

export interface ConvenioResumen {
  id: string;
  idEntEdu: string;
  idEntSs: string;
  contrato: string;
  fechaInicio: string;
  fechaFin: string;
  activo: boolean;
  estadoConvenio: EstadoConvenio;
  nombreEntidadSs: string;
  nombreEntidadEdu: string;
  municipioEntidadSs: string;
  tipoEntidadSs: string;
  imageEntidadSs: string | null;
  cuposDisponibles: number;
}

export interface ConvenioDetalle {
  id: string;
  idEntEdu: string;
  idEntSs: string;
  contrato: string;
  fechaInicio: string;
  fechaFin: string;
  activo: boolean;
  estadoConvenio: EstadoConvenio;
  urlDocumento: string | null;
  nombreEntidadSs: string;
  nitEntidadSs: string;
  direccionEntidadSs: string;
  telefonoEntidadSs: string;
  tipoEntidadSs: string;
  municipioEntidadSs: string;
  representanteLegalEntidadSs: string;
  imageEntidadSs: string | null;
  nombreEntidadEdu: string;
  responsable: string | null;
  correoResponsable: string | null;
  telefonoResponsable: string | null;
  cuposDisponibles: number;
}

export interface ConvenioRequest {
  idEntEdu: string;
  idEntSs: string;
  contrato?: string;
  tipoAlianza?: 'CONVENIO' | 'CONTRATO';
  tipoConvenio?: 'ESCRITO' | 'VERBAL';
  justificacion?: string;
  fechaInicio: string;
  fechaFin: string;
  urlDocumento?: string;
  responsable?: string;
  correoResponsable?: string;
  telefonoResponsable?: string;
}

export interface ConvenioStats {
  totalActivos: number;
  totalVigentes: number;
  totalPorRenovar: number;
  totalCuposDisponibles: number;
}
