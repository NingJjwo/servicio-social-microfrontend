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
    path: 'forgot-password',
    loadComponent: () =>
      import('feature-auth').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('feature-auth').then((m) => m.ResetPasswordComponent),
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
    path: 'coordinador',
    loadComponent: () =>
      import('./components/dashboard/dashboard-coordinador/dashboard-coordinador.component').then((m) => m.DashboardCoordinadorComponent),
    children: [
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
      { 
        path: 'inicio', 
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/inicio/inicio.component').then(m => m.InicioComponent) 
      },
      { 
        path: 'estudiantes', 
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/estudiantes/estudiantes.component').then(m => m.EstudiantesComponent) 
      },
      { 
        path: 'entidades', 
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/entidades/entidades.component').then(m => m.EntidadesComponent) 
      },
      { 
        path: 'solicitudes', 
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/solicitudes/solicitudes.component').then(m => m.SolicitudesComponent) 
      },
      { 
        path: 'configuracion', 
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/configuracion/configuracion.component').then(m => m.ConfiguracionComponent) 
      }
    ]
  },
  {
    path: '**',
    redirectTo: '',
  },
];
