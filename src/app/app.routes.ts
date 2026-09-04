import { Routes } from '@angular/router';
import { roleGuard } from '@guards/role.guard';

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
    canActivate: [roleGuard(['Estudiante'])],
    loadComponent: () =>
      import('./components/dashboard/dashboard-estudiante/dashboard-estudiante.component').then((m) => m.DashboardEstudianteComponent),
  },
  {
    path: 'catalogo-entidades',
    loadComponent: () =>
      import('./components/catalogo-entidades/catalogo-entidades.component').then((m) => m.CatalogoEntidadesComponent),
  },
  {
    path: 'soporte',
    canActivate: [roleGuard(['Estudiante'])],
    loadComponent: () =>
      import('./components/soporte/soporte.component').then((m) => m.SoporteComponent),
  },
  {
    path: 'coordinador',
    canActivate: [roleGuard(['Coordinador', 'Admin'])],
    loadComponent: () =>
      import('./components/dashboard/dashboard-coordinador/dashboard-coordinador.component').then((m) => m.DashboardCoordinadorComponent),
    children: [
      { path: '', redirectTo: '/coordinador/inicio', pathMatch: 'full' },
      {
        path: 'inicio',
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/inicio/inicio.component').then(m => m.InicioComponent)
      },
      {
        path: 'estudiantes',
        loadComponent: () =>
          import('./components/dashboard/dashboard-coordinador/gestion-estudiantes/gestion-estudiantes.component').then((m) => m.GestionEstudiantesComponent),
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
      },
      {
        path: 'validacion-entidades',
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/gestion-entidades/gestion-entidades.component').then(m => m.GestionEntidadesComponent)
      },
      {
        path: 'convenios',
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/convenios/convenios.component').then(m => m.ConveniosComponent)
      },
      {
        path: 'retroalimentacion',
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/retroalimentacion/retroalimentacion.component').then(m => m.RetroalimentacionComponent)
      },
      {
        path: 'anuncios',
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/gestion-anuncios/gestion-anuncios.component').then(m => m.GestionAnunciosComponent)
      },
      {
        path: 'adelanto-horas',
        loadComponent: () => import('./components/dashboard/dashboard-coordinador/pages/adelanto-horas/adelanto-horas.component').then(m => m.AdelantoHorasComponent)
      }

    ]
  },
  {
    path: 'entidad',
    canActivate: [roleGuard(['Entidad'])],
    loadComponent: () =>
      import('./components/dashboard/dashboard-entidad/dashboard-entidad.component').then((m) => m.DashboardEntidadComponent),
    children: [
      { path: '', redirectTo: '/entidad/plazas', pathMatch: 'full' },
      {
        path: 'plazas',
        loadComponent: () => import('./components/dashboard/dashboard-entidad/pages/gestion-plazas/gestion-plazas.component').then(m => m.GestionPlazasComponent)
      },
      {
        path: 'plazas/:ofertaId',
        loadComponent: () => import('./components/dashboard/dashboard-entidad/pages/dashboard-plaza/dashboard-plaza').then(m => m.DashboardPlazaComponent)
      }
    ]
  },
  {
    path: 'admin',
    canActivate: [roleGuard(['Admin'])],
    loadComponent: () =>
      import('./components/dashboard/dashboard-admin/dashboard-admin.component').then((m) => m.DashboardAdminComponent),
    children: [
      { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
      {
        path: 'usuarios',
        loadComponent: () => import('./components/dashboard/dashboard-admin/pages/usuarios/gestion-usuarios.component').then(m => m.GestionUsuariosComponent)
      },
      {
        path: 'tickets',
        loadComponent: () => import('./components/dashboard/dashboard-admin/pages/tickets/gestion-tickets.component').then(m => m.GestionTicketsComponent)
      },
      {
        path: 'config',
        loadComponent: () => import('./components/dashboard/dashboard-admin/pages/config/config-admin.component').then(m => m.ConfigAdminComponent)
      },
      {
        path: 'auditoria',
        loadComponent: () => import('./components/dashboard/dashboard-admin/pages/auditoria/auditoria.component').then(m => m.AuditoriaComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: '',
  },
];
