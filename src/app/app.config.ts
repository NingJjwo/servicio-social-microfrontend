import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';
import { AppTheme } from 'shared-ui';

import { routes } from './app.routes';
import { authInterceptor } from 'shared-auth';
import { responseInterceptor } from '@shared/interceptors/response.interceptor';
import { NOTIFICATION_CENTER } from '@shared/notifications/notification-center.token';
import { CHAT_CONTACTS } from '@shared/chat/chat-contacts.token';
import { AppNotificationCenterService } from './composition/notification-center.service';
import { AppChatContactsProvider } from './composition/app-chat-contacts.provider';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: NOTIFICATION_CENTER, useExisting: AppNotificationCenterService },
    { provide: CHAT_CONTACTS, useClass: AppChatContactsProvider },    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, responseInterceptor])),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: AppTheme,
        options: {
          darkModeSelector: '.dark-mode',
          cssLayer: {
            name: 'primeng',
            order: 'tailwind-base, primeng, tailwind-utilities',
          },
        },
      },
    }),
  ],
};
