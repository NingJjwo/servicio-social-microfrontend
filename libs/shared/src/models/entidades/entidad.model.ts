export enum EstadoEntidad {
  PENDIENTE_VALIDACION = 'PENDIENTE_VALIDACION',
  ACTIVA = 'ACTIVA',
  RECHAZADA = 'RECHAZADA',
  SUSPENDIDA = 'SUSPENDIDA'
}

export interface Entidad {
  id: string;
  nit: string;
  nombre: string;
  direccion: string;
  telefono: string;
  caracter: string;
  tipo: string;
  activo: boolean;
  representanteLegal: string;
  urlConvenio: string;
  urlCertificados: string;
  estado: EstadoEntidad;
  municipio?: {
    id: string;
    nombre: string;
  };
}

export interface ResumenColegio {
  colegioId: string;
  nombreColegio: string;
  totalEstudiantes: number;
  actividadesPorAprobar: number;
  estudiantesFinalizados: number;
  promedioHorasValidadas: number;
  porcentajeProgreso: number;
}

export interface DashboardEntidad {
  totalActividadesPorAprobar: number;
  totalEstudiantesEnCurso: number;
  totalEstudiantesFinalizados: number;
  totalPostulacionesPendientes: number;
  resumenPorColegio: ResumenColegio[];
}

