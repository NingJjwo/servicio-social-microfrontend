import { Routes } from '@angular/router';
import { roleGuard } from 'shared-auth';
import { DashboardAdminComponent } from './pages/dashboard/dashboard-admin.component';
import { GestionUsuariosComponent } from './pages/usuarios/gestion-usuarios.component';
import { GestionTicketsComponent } from './pages/tickets/gestion-tickets.component';
import { ConfigAdminComponent } from './pages/config/config-admin.component';
import { AuditoriaComponent } from './pages/auditoria/auditoria.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard(['Admin'])],
    component: DashboardAdminComponent,
    children: [
      { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
      { path: 'usuarios', component: GestionUsuariosComponent },
      { path: 'tickets', component: GestionTicketsComponent },
      { path: 'config', component: ConfigAdminComponent },
      { path: 'auditoria', component: AuditoriaComponent },
    ],
  },
];