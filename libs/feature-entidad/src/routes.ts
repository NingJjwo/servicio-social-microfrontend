import { Routes } from '@angular/router';
import { roleGuard } from 'shared-auth';
import { DashboardEntidadComponent } from './pages/dashboard/dashboard-entidad.component';
import { GestionPlazasComponent } from './pages/plazas/gestion-plazas.component';
import { DetallePlazaComponent } from './pages/detalle-plaza/detalle-plaza.component';
import { ConfiguracionEntidadComponent } from './pages/configuracion/configuracion-entidad.component';
import { SoporteComponent } from '@shared/components/soporte/soporte.component';

export const ENTIDAD_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard(['Entidad'])],
    component: DashboardEntidadComponent,
    children: [
      { path: '', redirectTo: 'plazas', pathMatch: 'full' },
      { path: 'plazas', component: GestionPlazasComponent },
      { path: 'plazas/:ofertaId', component: DetallePlazaComponent },
      { path: 'configuracion', component: ConfiguracionEntidadComponent },
      { path: 'soporte', component: SoporteComponent },
    ],
  },
];