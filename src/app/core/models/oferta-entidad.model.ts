export interface OfertaEntidad {
    id: string;
    imageUrl: string;
    nombre: string;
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
}