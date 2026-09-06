import { Routes } from '@angular/router';
import { roleGuard } from 'shared-auth';
import { DashboardEstudianteComponent } from './pages/dashboard/dashboard-estudiante.component';
import { SoporteComponent } from './pages/soporte/soporte.component';

export const ESTUDIANTE_ROUTES: Routes = [
  {
    path: 'estudiante',
    canActivate: [roleGuard(['Estudiante'])],
    component: DashboardEstudianteComponent,
  },
  {
    path: 'soporte',
    canActivate: [roleGuard(['Estudiante'])],
    component: SoporteComponent,
  },
];