import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { CatalogoEntidadesComponent } from './catalogo-entidades/catalogo-entidades.component';

export const LANDING_ROUTES: Routes = [
  { path: '', component: HomeComponent },
  { path: 'catalogo-entidades', component: CatalogoEntidadesComponent },
];