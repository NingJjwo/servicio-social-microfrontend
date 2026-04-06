export interface OfertaEntidad {
    id: string;
    nombre: string;
    nombreEntidad: string;
    municipio: string;
    departamento: string;
    descripcion: string;
    fechaInicio: Date;
    fechaFin: Date;
    cupos: number;
}