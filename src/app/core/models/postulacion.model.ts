export interface Postulacion {
    id: string;
    nombreOferta: string;
    estado: boolean;
    fechaAceptado?: Date;
}

export interface PostulacionRequest {
    idEstudiante: string;
    idOfertaEntSs: string;
    estado: boolean;
    fechaAceptado: Date;
}