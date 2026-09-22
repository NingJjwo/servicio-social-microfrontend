import { Routes } from '@angular/router';
import { LoginPageComponent } from './lib/login-page/login-page.component';
import { ForgotPasswordComponent } from './lib/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './lib/reset-password/reset-password.component';

export const AUTH_ROUTES: Routes = [
  { path: 'login', component: LoginPageComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
];