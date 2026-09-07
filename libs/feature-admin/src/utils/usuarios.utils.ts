export type BadgeSeverity = 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast';

export interface RolConfig {
  value: string;
  label: string;
  severity: BadgeSeverity;
  icon: string;
  desc: string;
  color: string;
}

export const ROLES_CONFIG: RolConfig[] = [
  {
    value: 'Admin',
    label: 'Administrador',
    severity: 'danger',
    icon: 'pi pi-shield',
    desc: 'Acceso total al sistema y gestión de usuarios.',
    color: 'bg-rose-500',
  },
  {
    value: 'Coordinador',
    label: 'Coordinador',
    severity: 'info',
    icon: 'pi pi-verified',
    desc: 'Gestión de convenios, proyectos y seguimiento.',
    color: 'bg-indigo-500',
  },
  {
    value: 'Entidad',
    label: 'Entidad',
    severity: 'warn',
    icon: 'pi pi-building',
    desc: 'Publicación de plazas y validación de horas.',
    color: 'bg-amber-500',
  },
  {
    value: 'Estudiante',
    label: 'Estudiante',
    severity: 'success',
    icon: 'pi pi-user',
    desc: 'Postulaciones y registro de actividades.',
    color: 'bg-emerald-500',
  },
];

const rolMetaMatcher = (role: string) => (config: RolConfig) => config.value.toLowerCase() === role.toLowerCase();

export function getRoleSeverity(role: string): BadgeSeverity {
  return ROLES_CONFIG.find(rolMetaMatcher(role))?.severity ?? 'secondary';
}