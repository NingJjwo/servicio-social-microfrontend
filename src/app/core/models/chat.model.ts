export interface SalaChat {
    id: string;
    estudianteId: string;
    estudianteNombre?: string;
    entidadId: string;
    entidadNombre?: string;
    fechaCreacion: string | Date;
    ultimoMensaje?: MensajeChat;
    mensajesNoLeidos?: number;
}

export interface MensajeChat {
    id: string;
    salaId: string;
    enviadoPorId: string;
    esEstudiante: boolean;
    contenido?: string;
    archivo?: string;
    leido: boolean;
    fechaCreacion: string | Date;
}
