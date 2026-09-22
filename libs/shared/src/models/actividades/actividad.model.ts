export interface Actividad {
    id: string;
    titulo: string;
    descripcion: string;
    tipo: string;
    valorHoras: number;
    horaInicio: Date | string;
    horaFin: Date | string;
    ofertaEntidad?: string;
}

export interface ActividadRequest {
    titulo: string;
    descripcion: string;
    tipo: string;
    valorHoras: number;
    horaInicio: string | Date;
    horaFin: string | Date;
    ofertaEntidad?: string;
}

