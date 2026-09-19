import { Routes } from '@angular/router';
import { roleGuard } from 'shared-auth';
import { DashboardEstudianteComponent } from './pages/dashboard/dashboard-estudiante.component';
import { EstudianteShellComponent } from './pages/shell/estudiante-shell.component';
import { SoporteComponent } from '@shared/components/soporte/soporte.component';

export const ESTUDIANTE_ROUTES: Routes = [
  {
    path: 'estudiante',
    canActivate: [roleGuard(['Estudiante'])],
    component: EstudianteShellComponent,
    children: [
      { path: '', component: DashboardEstudianteComponent },
      { path: 'soporte', component: SoporteComponent },
    ],
  },
];