export interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_expires_in: number;
  refresh_token: string;
  token_type: string;
  id_token: string;
  'not-before-policy': number;
  session_state: string;
  scope: string;
}

export interface JwtPayload {
  exp?: number;
  iat?: number;
  jti?: string;
  iss?: string;
  sub?: string;
  typ?: string;
  azp?: string;
  session_state?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  preferred_username?: string;
  email?: string;
  email_verified?: boolean;
  realm_access?: {
    roles: string[];
  };
  'ss-id'?: string;
  'ss-id-ent-edu'?: string;
  id_ent_ss?: string;
  [key: string]: any;
}

export interface RegisterRequest {
  identificacion: string;
  idTipoIdentificacion: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  direccion: string;
  correo: string;
  clave: string;
  genero: string;
  idEntidadEducativa?: string;
  idEntidadSs?: string;
  idGrado?: string;
  fechaNacimiento?: string;
  aceptaTerminos?: boolean;
  acudienteNombre?: string;
}

export type RegisterType = 'estudiante' | 'entidad' | 'colegio';

export interface TipoIdentificacion {
  id: string;
  tipo: string;
}

export interface Entidad {
  id: string;
  nombre: string;
  tipo: 'EDUCATIVA' | 'SERVICIO_SOCIAL';
  nit: string;
}
