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
    path: 'register/:type',
    loadComponent: () =>
      import('feature-auth').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'estudiante',
    loadComponent: () =>
      import('./components/dashboard/dashboard-estudiante/dashboard-estudiante.component').then((m) => m.DashboardEstudianteComponent),
  },
  {
    path: 'coordinador',
    loadComponent: () =>
      import('./components/dashboard/dashboard-coordinador/dashboard-coordinador.component').then((m) => m.DashboardCoordinadorComponent),
    children: [
      {
        path: '',
        redirectTo: 'panel',
        pathMatch: 'full'
      },
      {
        path: 'panel',
        loadComponent: () =>
          import('./components/dashboard/dashboard-coordinador/panel-general/panel-general.component').then((m) => m.PanelGeneralComponent),
      },
      {
        path: 'estudiantes',
        loadComponent: () =>
          import('./components/dashboard/dashboard-coordinador/gestion-estudiantes/gestion-estudiantes.component').then((m) => m.GestionEstudiantesComponent),
      }
    ]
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
