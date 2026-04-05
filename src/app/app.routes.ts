import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('feature-auth').then((m) => m.LoginPageComponent),
  },
  {
    path: 'estudiante',
    loadComponent: () =>
      import('./components/dashboard/dashboard-estudiante/dashboard-estudiante.component').then((m) => m.DashboardEstudianteComponent),
  },
  {
    path: 'register/:type',
    loadComponent: () =>
      import('feature-auth').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'catalogo-entidades',
    loadComponent: () =>
      import('./components/catalogo-entidades/catalogo-entidades.component').then((m) => m.CatalogoEntidadesComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
