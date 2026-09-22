import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('feature-landing').then((m) => m.LANDING_ROUTES),
  },
  {
    path: '',
    loadChildren: () => import('feature-auth').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    loadChildren: () => import('feature-estudiante').then((m) => m.ESTUDIANTE_ROUTES),
  },
  {
    path: 'coordinador',
    loadChildren: () =>
      import('feature-coordinador').then((m) => m.COORDINADOR_ROUTES),
  },
  {
    path: 'entidad',
    loadChildren: () => import('feature-entidad').then((m) => m.ENTIDAD_ROUTES),
  },
  {
    path: 'admin',
    loadChildren: () => import('feature-admin').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '**',
    redirectTo: '',
  },
];