export interface ActividadEstudiante {
    id: string;
    idActividad: string;
    idEstudiante: string;
    asistencia: boolean;
    observacion: string;
    archivoEvidencia: string;
    retroalimentacionEst: string;
    retroalimentacionEnt: string;
    calificacion: number;
    valorHoras: number;
}

export interface ActividadEstudianteRequest {
    idActividad: string;
    idEstudiante: string;
    archivoEvidencia: string;
    retroalimentacionEst: string;
}

export interface CalificacionActividadEstudiante {
    calificacion: number;
    observacion: string;
    retroalimentacionEnt: string;
}