import { Routes } from '@angular/router';
import { roleGuard } from 'shared-auth';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('feature-landing/home/home.component').then((m) => m.HomeComponent),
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
      import('feature-estudiante/pages/dashboard/dashboard-estudiante.component').then((m) => m.DashboardEstudianteComponent),
  },
  {
    path: 'catalogo-entidades',
    loadComponent: () =>
      import('feature-landing/catalogo-entidades/catalogo-entidades.component').then((m) => m.CatalogoEntidadesComponent),
  },
  {
    path: 'soporte',
    canActivate: [roleGuard(['Estudiante'])],
    loadComponent: () =>
      import('feature-estudiante/pages/soporte/soporte.component').then((m) => m.SoporteComponent),
  },
  {
    path: 'coordinador',
    canActivate: [roleGuard(['Coordinador', 'Admin'])],
    loadComponent: () =>
      import('feature-coordinador/pages/dashboard/dashboard-coordinador.component').then((m) => m.DashboardCoordinadorComponent),
    children: [
      { path: '', redirectTo: '/coordinador/inicio', pathMatch: 'full' },
      {
        path: 'inicio',
        loadComponent: () => import('feature-coordinador/pages/inicio/inicio.component').then(m => m.InicioComponent)
      },
      {
        path: 'estudiantes',
        loadComponent: () =>
          import('feature-coordinador/components/gestion-estudiantes/gestion-estudiantes.component').then((m) => m.GestionEstudiantesComponent),
      },
      {
        path: 'entidades',
        loadComponent: () => import('feature-coordinador/pages/entidades/entidades.component').then(m => m.EntidadesComponent)
      },
      {
        path: 'solicitudes',
        loadComponent: () => import('feature-coordinador/pages/solicitudes/solicitudes.component').then(m => m.SolicitudesComponent)
      },
      {
        path: 'configuracion',
        loadComponent: () => import('feature-coordinador/pages/configuracion/configuracion.component').then(m => m.ConfiguracionComponent)
      },
      {
        path: 'validacion-entidades',
        loadComponent: () => import('feature-coordinador/components/gestion-entidades/gestion-entidades.component').then(m => m.GestionEntidadesComponent)
      },
      {
        path: 'convenios',
        loadComponent: () => import('feature-coordinador/pages/convenios/convenios.component').then(m => m.ConveniosComponent)
      },
      {
        path: 'retroalimentacion',
        loadComponent: () => import('feature-coordinador/pages/retroalimentacion/retroalimentacion.component').then(m => m.RetroalimentacionComponent)
      },
      {
        path: 'anuncios',
        loadComponent: () => import('feature-coordinador/pages/gestion-anuncios/gestion-anuncios.component').then(m => m.GestionAnunciosComponent)
      },
      {
        path: 'adelanto-horas',
        loadComponent: () => import('feature-coordinador/pages/adelanto-horas/adelanto-horas.component').then(m => m.AdelantoHorasComponent)
      }

    ]
  },
  {
    path: 'entidad',
    canActivate: [roleGuard(['Entidad'])],
    loadComponent: () =>
      import('feature-entidad/pages/dashboard/dashboard-entidad.component').then((m) => m.DashboardEntidadComponent),
    children: [
      { path: '', redirectTo: '/entidad/plazas', pathMatch: 'full' },
      {
        path: 'plazas',
        loadComponent: () => import('feature-entidad/pages/plazas/gestion-plazas.component').then(m => m.GestionPlazasComponent)
      },
      {
        path: 'plazas/:ofertaId',
        loadComponent: () => import('feature-entidad/pages/detalle-plaza/detalle-plaza.component').then(m => m.DetallePlazaComponent)
      }
    ]
  },
  {
    path: 'admin',
    canActivate: [roleGuard(['Admin'])],
    loadComponent: () =>
      import('feature-admin/pages/dashboard/dashboard-admin.component').then((m) => m.DashboardAdminComponent),
    children: [
      { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
      {
        path: 'usuarios',
        loadComponent: () => import('feature-admin/pages/usuarios/gestion-usuarios.component').then(m => m.GestionUsuariosComponent)
      },
      {
        path: 'tickets',
        loadComponent: () => import('feature-admin/pages/tickets/gestion-tickets.component').then(m => m.GestionTicketsComponent)
      },
      {
        path: 'config',
        loadComponent: () => import('feature-admin/pages/config/config-admin.component').then(m => m.ConfigAdminComponent)
      },
      {
        path: 'auditoria',
        loadComponent: () => import('feature-admin/pages/auditoria/auditoria.component').then(m => m.AuditoriaComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: '',
  },
];
