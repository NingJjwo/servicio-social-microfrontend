export interface Actividad {
    id: string;
    titulo: string;
    descripcion: string;
    tipo: string;
    valorHoras: number;
    horaInicio: Date;
    horaFin: Date;
}