import { Routes } from '@angular/router';
import { roleGuard } from 'shared-auth';
import { DashboardCoordinadorComponent } from './pages/dashboard/dashboard-coordinador.component';
import { InicioComponent } from './pages/inicio/inicio.component';
import { GestionEstudiantesComponent } from './components/gestion-estudiantes/gestion-estudiantes.component';
import { SolicitudesComponent } from './pages/solicitudes/solicitudes.component';
import { ConfiguracionComponent } from './pages/configuracion/configuracion.component';
import { GestionEntidadesComponent } from './components/gestion-entidades/gestion-entidades.component';
import { ConveniosComponent } from './pages/convenios/convenios.component';
import { RetroalimentacionComponent } from './pages/retroalimentacion/retroalimentacion.component';
import { GestionAnunciosComponent } from './pages/gestion-anuncios/gestion-anuncios.component';
import { AdelantoHorasComponent } from './pages/adelanto-horas/adelanto-horas.component';

export const COORDINADOR_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard(['Coordinador', 'Admin'])],
    component: DashboardCoordinadorComponent,
    children: [
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
      { path: 'inicio', component: InicioComponent },
      { path: 'estudiantes', component: GestionEstudiantesComponent },
      { path: 'solicitudes', component: SolicitudesComponent },
      { path: 'configuracion', component: ConfiguracionComponent },
      { path: 'validacion-entidades', component: GestionEntidadesComponent },
      { path: 'convenios', component: ConveniosComponent },
      { path: 'retroalimentacion', component: RetroalimentacionComponent },
      { path: 'anuncios', component: GestionAnunciosComponent },
      { path: 'adelanto-horas', component: AdelantoHorasComponent },
    ],
  },
];