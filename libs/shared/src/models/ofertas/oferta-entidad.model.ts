import { Postulacion } from '../postulaciones/postulacion.model';

export interface OfertaEntidad {
    id: string;
    nombre: string;
    idEntidad: string;
    nombreEntidad: string;
    municipio: string;
    departamento: string;
    descripcion: string;
    fechaInicio: Date;
    fechaFin: Date;
    cupos: number;
    horario: string;
    requisitos: string;
    estado: string;
    imageUrl?: string;
    dominantColor?: string;
    brandColor?: string;
    userPostulacion?: Postulacion | undefined;
    isAcceptedHere?: boolean;
}

export interface OfertaEntidadRequest {
    nombre: string;
    descripcion: string;
    fechaInicio: string;
    fechaFin: string;
    cupos: number;
    horario: string;
    requisitos: string;
    estado: string;
    idEntidadSs: string;
}