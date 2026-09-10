import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { AuthService } from 'shared-auth';
import { UsuarioService } from '@services/usuarios/usuario.service';
import { PostulacionService } from '@services/postulaciones/postulacion.service';
import { EstudianteService } from '@services/estudiantes/estudiante.service';
import { OfertaEntidadService } from '@services/ofertas/oferta-entidad.service';
import { EntidadService } from '@services/entidades/entidad.service';
import { Usuario } from '@models/usuarios/usuario.model';
import { Postulacion } from '@models/postulaciones/postulacion.model';
import { OfertaEntidad } from '@models/ofertas/oferta-entidad.model';
import {
  CHAT_CONTACTS,
  ChatContact,
  ChatContactsProvider,
} from '@shared/chat/chat-contacts.token';

@Injectable({
  providedIn: 'root',
})
export class AppChatContactsProvider implements ChatContactsProvider {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly postulacionService = inject(PostulacionService);
  private readonly estudianteService = inject(EstudianteService);
  private readonly ofertaEntidadService = inject(OfertaEntidadService);
  private readonly entidadService = inject(EntidadService);

  loadContacts(): Observable<ChatContact[]> {
    const payload = this.authService.currentUser();
    const rawId = payload?.['ss-id'];
    const currentUserId = Array.isArray(rawId) ? rawId[0] : rawId || '';
    const roles = this.authService.getUserRoles().map((r) => r.toLowerCase());

    return this.usuarioService.getUsuario(currentUserId).pipe(
      catchError(() => of(null)),
      switchMap((user) => {
        if (!user) return of([]);
        if (roles.includes('estudiante')) return this.estudianteContacts(user, currentUserId);
        if (roles.includes('entidad')) return this.entidadContacts(user);
        if (roles.includes('coordinador')) return this.coordinadorContacts(user);
        return of([]);
      })
    );
  }

  private estudianteContacts(user: Usuario, currentUserId: string): Observable<ChatContact[]> {
    const entEduId = user.entidadEducativa;
    const entEdu$: Observable<ChatContact | null> = entEduId
      ? this.entidadService.getById(entEduId).pipe(
          map((entidad) => ({
            id: entEduId,
            name: entidad.nombre || 'Entidad Educativa',
            type: 'ENTIDAD_EDUCATIVA',
            estudianteId: currentUserId,
          })),
          catchError(() => of({
            id: entEduId,
            name: 'Entidad Educativa',
            type: 'ENTIDAD_EDUCATIVA',
            estudianteId: currentUserId,
          }))
        )
      : of(null);

    const ss$: Observable<ChatContact | null> = this.postulacionService.getByEstudiante(currentUserId).pipe(
      catchError(() => of([])),
      switchMap((posts: Postulacion[]) => {
        const aceptada = posts.find((p) => p.estado === true);
        if (!aceptada?.idOfertaEntSs) return of(null);
        return this.ofertaEntidadService.getById(aceptada.idOfertaEntSs).pipe(
          map((oferta) =>
            oferta?.idEntidad
              ? {
                  id: oferta.idEntidad,
                  name: oferta.nombreEntidad || 'Entidad SS',
                  type: 'ENTIDAD_SS',
                  estudianteId: currentUserId,
                }
              : null
          ),
          catchError(() => of(null))
        );
      })
    );

    return forkJoin([entEdu$, ss$]).pipe(
      map((pair) => pair.filter((c): c is ChatContact => c !== null))
    );
  }

  private entidadContacts(user: Usuario): Observable<ChatContact[]> {
    const entidadSsId = user.idEntidadSs;
    if (!entidadSsId) {
      console.warn('[ChatContacts] ENTIDAD: No se encontró idEntidadSs en el usuario');
      return of([]);
    }

    return this.ofertaEntidadService.getByEntidadSs(entidadSsId).pipe(
      catchError(() => of([])),
      switchMap((ofertas: OfertaEntidad[]) => {
        if (ofertas.length === 0) return of([]);
        const queries = ofertas.map((oferta) =>
          this.postulacionService.getByOfertaId(oferta.id).pipe(
            catchError(() => of([])),
            switchMap((posts: Postulacion[]) => {
              const aceptados = posts.filter(
                (p) => p.estado === true && p.idEstudiante
              );
              if (aceptados.length === 0) return of([]);
              const seen = new Set<string>();
              const uniq = aceptados.filter((p) =>
                seen.has(p.idEstudiante!) ? false : (seen.add(p.idEstudiante!), true)
              );
              return forkJoin(
                uniq.map((p) =>
                  this.usuarioService.getUsuario(p.idEstudiante!).pipe(
                    map((u: Usuario) => ({
                      id: p.idEstudiante!,
                      name: `${u.nombres} ${u.apellidos}`,
                      type: 'ESTUDIANTE',
                      entidadId: entidadSsId,
                    })),
                    catchError(() =>
                      of({ id: p.idEstudiante!, name: 'Estudiante', type: 'ESTUDIANTE', entidadId: entidadSsId })
                    )
                  )
                )
              );
            })
          )
        );
        return forkJoin(queries).pipe(map((groups) => groups.flat()));
      })
    );
  }

  private coordinadorContacts(user: Usuario): Observable<ChatContact[]> {
    const entEduId = user.entidadEducativa;
    if (!entEduId) {
      console.warn('[ChatContacts] COORDINADOR: No se encontró entidadEducativa en el usuario');
      return of([]);
    }

    return this.estudianteService.getAllEstudiantes(entEduId).pipe(
      map((estudiantes) =>
        estudiantes.map((e) => ({
          id: String(e.id),
          name: `${e.nombres} ${e.apellidos}`,
          type: 'ESTUDIANTE',
          entidadId: entEduId,
        }))
      ),
      catchError((err) => {
        console.error('[ChatContacts] Error cargando estudiantes para coordinador', err);
        return of([]);
      })
    );
  }
}

export { CHAT_CONTACTS };
