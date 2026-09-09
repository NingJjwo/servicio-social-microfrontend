import { Postulacion } from '@models/postulaciones/postulacion.model';

export interface Etapa {
  numero: number;
  titulo: string;
  subtitulo: string;
  estado: 'completada' | 'activa' | 'pendiente';
}

export function calcularEtapas(
  postulaciones: Postulacion[],
  horasCompletadas: number,
  horasTotales: number,
  certificadoHabilitado: boolean
): Etapa[] {
  const etapas: Etapa[] = [
    { numero: 1, titulo: 'Inscripción y documentos', subtitulo: 'Pendiente', estado: 'pendiente' },
    { numero: 2, titulo: 'Asignación de entidad', subtitulo: 'Pendiente', estado: 'pendiente' },
    { numero: 3, titulo: 'Cumplimiento de horas', subtitulo: 'Pendiente', estado: 'pendiente' },
    { numero: 4, titulo: 'Evaluación por entidad', subtitulo: 'Pendiente', estado: 'pendiente' }
  ];

  const postulacionAceptada = postulaciones.find(p => p.estado === true);
  
  etapas[0] = calcularEtapaInscripcion(postulaciones, postulacionAceptada);
  etapas[1] = calcularEtapaAsignacion(postulacionAceptada, etapas[0].estado);
  etapas[2] = calcularEtapaCumplimiento(horasCompletadas, horasTotales, etapas[1].estado);
  etapas[3] = calcularEtapaCertificado(certificadoHabilitado, etapas[2].estado);

  return etapas;
}

function calcularEtapaInscripcion(
  postulaciones: Postulacion[],
  postulacionAceptada: Postulacion | undefined
): Etapa {
  if (postulaciones.length === 0) {
    return {
      numero: 1,
      titulo: 'Inscripción y documentos',
      subtitulo: 'Debes realizar la postulacion a una oferta de servicio social',
      estado: 'activa'
    };
  }

  if (postulacionAceptada) {
    const fecha = postulacionAceptada.fechaAceptado
      ? new Date(postulacionAceptada.fechaAceptado).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      : 'Pendiente';
    return {
      numero: 1,
      titulo: 'Inscripción y documentos',
      subtitulo: `Completado · ${fecha}`,
      estado: 'completada'
    };
  }

  return {
    numero: 1,
    titulo: 'Inscripción y documentos',
    subtitulo: 'esperando aceptacion de tu postulacion',
    estado: 'activa'
  };
}

function calcularEtapaAsignacion(
  postulacionAceptada: Postulacion | undefined,
  etapaAnteriorEstado: 'completada' | 'activa' | 'pendiente'
): Etapa {
  if (etapaAnteriorEstado === 'completada' && postulacionAceptada) {
    return {
      numero: 2,
      titulo: 'Asignación de entidad',
      subtitulo: postulacionAceptada.nombreOferta,
      estado: 'completada'
    };
  }

  return {
    numero: 2,
    titulo: 'Asignación de entidad',
    subtitulo: 'pendiente',
    estado: etapaAnteriorEstado === 'activa' ? 'pendiente' : 'pendiente'
  };
}

function calcularEtapaCumplimiento(
  horasCompletadas: number,
  horasTotales: number,
  etapaAnteriorEstado: 'completada' | 'activa' | 'pendiente'
): Etapa {
  if (etapaAnteriorEstado === 'completada') {
    if (horasCompletadas >= horasTotales) {
      return {
        numero: 3,
        titulo: 'Cumplimiento de horas',
        subtitulo: `${horasCompletadas}/${horasTotales}h · Completado`,
        estado: 'completada'
      };
    }
    return {
      numero: 3,
      titulo: 'Cumplimiento de horas',
      subtitulo: `${horasCompletadas}/${horasTotales}h · En curso`,
      estado: 'activa'
    };
  }

  return {
    numero: 3,
    titulo: 'Cumplimiento de horas',
    subtitulo: 'pendiente',
    estado: 'pendiente'
  };
}

function calcularEtapaCertificado(
  certificadoHabilitado: boolean,
  etapaAnteriorEstado: 'completada' | 'activa' | 'pendiente'
): Etapa {
  if (etapaAnteriorEstado === 'completada') {
    return {
      numero: 4,
      titulo: 'Certificado de cumplimiento',
      subtitulo: certificadoHabilitado ? 'Habilitado para descarga' : 'Pendiente por completar horas',
      estado: 'activa'
    };
  }

  return {
    numero: 4,
    titulo: 'Evaluación por entidad',
    subtitulo: 'pendiente',
    estado: 'pendiente'
  };
}

export function calcularEtapaActual(etapas: Etapa[]): number {
  const indexActiva = etapas.findIndex(e => e.estado === 'activa');
  if (indexActiva !== -1) return indexActiva + 1;
  
  const indexUltimaCompletada = etapas.map(e => e.estado).lastIndexOf('completada');
  if (indexUltimaCompletada !== -1) {
    return Math.min(indexUltimaCompletada + 2, etapas.length);
  }
  
  return 1;
}
