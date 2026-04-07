export interface Postulacion {
    id: string;
    nombreOferta: string;
    estado: boolean;
    fechaAceptado?: Date;
    rechazado: boolean;
}

export interface PostulacionRequest {
    idEstudiante: string;
    idOfertaEntSs: string;
}