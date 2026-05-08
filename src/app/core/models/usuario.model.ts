export interface Usuario {
    identificacion: string;
    tipoIdentificacion: string;
    nombres: string;
    apellidos: string;
    correo: string;
    telefono: string;
    direccion: string;
    entidadEducativa?: string;
    nombreEntidadEdu?: string;
    entidadSs?: string;
    idEntidadSs?: string;
    grado?: string;
    activo: boolean;
}