export interface Postulacion {
    id: string;
    idEstudiante: string;
    idOfertaEntSs: string;
    estado: boolean;
    fechaAceptado?: Date;
}