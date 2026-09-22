import { ConvenioResumen, ConvenioStats, EstadoConvenio } from '../models/convenio.model';

export function calcularStats(convenios: ConvenioResumen[]): ConvenioStats {
  return {
    totalActivos: convenios.filter(c => c.activo).length,
    totalVigentes: convenios.filter(c => c.estadoConvenio === EstadoConvenio.ACTIVO).length,
    totalPorRenovar: convenios.filter(c => c.estadoConvenio === EstadoConvenio.POR_RENOVAR).length,
    totalCuposDisponibles: convenios.reduce((acc, c) => acc + (c.cuposDisponibles ?? 0), 0)
  };
}