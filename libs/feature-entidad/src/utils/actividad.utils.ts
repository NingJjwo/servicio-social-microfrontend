export interface ActividadTipoOption {
  label: string;
  value: string;
}

export const TIPOS_ACTIVIDAD: ActividadTipoOption[] = [
  { label: 'Presencial', value: 'Presencial' },
  { label: 'Virtual', value: 'Virtual' },
  { label: 'Híbrido', value: 'Híbrido' },
  { label: 'Taller', value: 'Taller' },
  { label: 'Capacitación', value: 'Capacitación' },
  { label: 'Proyecto', value: 'Proyecto' },
  { label: 'Jornada', value: 'Jornada' }
];
