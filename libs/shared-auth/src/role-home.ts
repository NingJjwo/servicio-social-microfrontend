export type RoleName = 'Admin' | 'Coordinador' | 'Entidad' | 'Estudiante';

export const ROLES: Record<RoleName, RoleName> = {
  Admin: 'Admin',
  Coordinador: 'Coordinador',
  Entidad: 'Entidad',
  Estudiante: 'Estudiante',
};

export const ROLE_HOME: Array<{ role: RoleName; path: string }> = [
  { role: ROLES.Admin, path: '/admin' },
  { role: ROLES.Coordinador, path: '/coordinador/inicio' },
  { role: ROLES.Entidad, path: '/entidad/plazas' },
  { role: ROLES.Estudiante, path: '/estudiante' },
];

export const CONTEXT_ROLE: Record<string, RoleName> = {
  admin: ROLES.Admin,
  coordinador: ROLES.Coordinador,
  entidad: ROLES.Entidad,
  estudiante: ROLES.Estudiante,
};

export const DEFAULT_ROLE_HOME = '/estudiante';

export function homeForRole(role: RoleName): string {
  const entry = ROLE_HOME.find((item) => item.role === role);
  return entry ? entry.path : DEFAULT_ROLE_HOME;
}

export function firstHeldHome(roles: string[]): string | null {
  const entry = ROLE_HOME.find((item) => roles.includes(item.role));
  return entry ? entry.path : null;
}

export function firstHeldRole(roles: string[]): RoleName | null {
  const entry = ROLE_HOME.find((item) => roles.includes(item.role));
  return entry ? entry.role : null;
}

export function slugForRole(role: RoleName): string | undefined {
  const entry = Object.entries(CONTEXT_ROLE).find(([, mapped]) => mapped === role);
  return entry ? entry[0] : undefined;
}

export function contextRoleOf(context: string | undefined): RoleName | undefined {
  return context ? CONTEXT_ROLE[context] : undefined;
}

export function holdsContextRole(roles: string[], context: string | undefined): boolean {
  const mapped = contextRoleOf(context);
  return !!mapped && roles.includes(mapped);
}

export function primaryRoleLabel(roles: string[]): string {
  const order = ['Admin', 'Coordinador', 'Entidad', 'Estudiante'];
  for (const role of order) {
    if (roles.includes(role)) return role;
  }
  return 'Sin rol';
}
