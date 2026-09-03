export type Audiencia = 'TODOS' | 'ESTUDIANTES' | 'ENTIDADES';

export interface AnuncioRequest {
    titulo: String;
    contenido: string;
    fechaPublicacion?: string;
    fechaExpiracion?: string;
    urgente: boolean;
    audiencia: Audiencia;
}

export interface AnuncioResponse {
    id: string;
    titulo: string;
    contenido: string;
    fechaPublicacion: string;
    fechaExpiracion?: string;
    urgente: boolean;
    audiencia: Audiencia;
    archivado: boolean;
    leido: boolean;
    totalLecturas: number;
}
