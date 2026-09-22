import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/** Contacto resolvible para abrir sala de chat. */
export interface ChatContact {
  id: string;
  name: string;
  type: string;
  estudianteId?: string;
  entidadId?: string;
}

/**
 * Descubrimiento de contactos por rol (libs/shared).
 *
 * El widget lo consume sin conocer los dominios; la raíz de
 * composición (src/app) provee la implementación que orquesta
 * postulaciones/ofertas/usuarios. Dirección válida: shared define,
 * app implementa.
 */
export interface ChatContactsProvider {
  loadContacts(): Observable<ChatContact[]>;
}

export const CHAT_CONTACTS = new InjectionToken<ChatContactsProvider>(
  'CHAT_CONTACTS'
);
