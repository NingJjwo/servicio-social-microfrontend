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
    path: '**',
    redirectTo: '',
  },
];
