export interface DashboardResumen {
  totalEstudiantes: number;
  completados: number;
  enProceso: number;
  sinIniciar: number;
  porcentajeCumplimientoGlobal: number;
}

export interface SeguimientoEstudiante {
  estudianteId: string;
  nombre: string;
  grado: string;
  entidadNombre: string;
  horasValidadas: number;
  horasTotales: number;
  porcentajeProgreso: number;
  estado: string;
  alertaCritica: boolean;
  ultimaActividad?: string;
}

export interface EvolucionMensual {
  mes: string;
  horas: number;
}

export interface CumplimientoGrado {
  grado: string;
  porcentaje: number;
}

export interface TopEntidad {
  nombre: string;
  horas: number;
  estudiantes: number;
}

export interface DashboardEstadisticas {
  evolucionMensual: EvolucionMensual[];
  cumplimientoPorGrado: CumplimientoGrado[];
  topEntidades: TopEntidad[];
}

export interface BitacoraActividad {
  fecha: string;
  actividad: string;
  horas: number;
  estado: string;
}

export interface DetalleEstudiante {
  perfil: {
    identificacion: string;
    correo: string;
    telefono: string;
  };
  entidad: {
    nombre: string;
    tutor: string;
  };
  bitacoraReciente: BitacoraActividad[];
}
