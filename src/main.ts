import { provideHttpClient } from '@angular/common/http';
import { ErrorHandler, inject, isDevMode, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  PreloadAllModules,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { provideTransloco } from '@jsverse/transloco';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { UI_LANGUAGES } from './app/domain/model/settings';
import { TranslocoHttpLoader } from './app/i18n/transloco-loader';
import {
  provideBackup,
  provideCardPresentation,
  provideCardScanning,
  provideCardStorage,
  providePhotos,
} from './app/infrastructure/providers';
import { LanguageService } from './app/ui/language.service';
import { TelemetryErrorHandler } from './app/ui/telemetry-error-handler';

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: ErrorHandler, useClass: TelemetryErrorHandler },
    provideIonicAngular(),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideHttpClient(),
    provideCardStorage(),
    provideCardPresentation(),
    provideCardScanning(),
    provideBackup(),
    providePhotos(),
    provideTransloco({
      config: {
        availableLangs: [...UI_LANGUAGES],
        defaultLang: 'en',
        fallbackLang: 'en',
        missingHandler: { useFallbackTranslation: true },
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
    // The app starts in the chosen language, without showing English first (ADR-0027).
    provideAppInitializer(() => inject(LanguageService).init()),
  ],
});
