import { Component, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AUTH_APP_NAME, AUTH_LOGO_URL } from '../../utils/auth.constants';

export type AuthShellAccent = 'blue' | 'purple' | 'teal';

@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './auth-shell.component.html',
  styleUrl: './auth-shell.component.scss',
})
export class AuthShellComponent {
  private readonly location = inject(Location);

  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly iconClass = input('');
  readonly accent = input<AuthShellAccent>('blue');
  readonly highlights = input<string[]>([]);

  readonly logoUrl = AUTH_LOGO_URL;
  readonly appName = AUTH_APP_NAME;

  goBack() {
    this.location.back();
  }
}