import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  isDevMode,
  provideAppInitializer,
  inject,
  LOCALE_ID,
} from '@angular/core';
import {
  provideRouter,
  withErrorBoundaries,
  withViewTransitions,
} from '@angular/router';
import {
  provideHttpClient,
  withInterceptors,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeSk from '@angular/common/locales/sk';
import { provideTransloco } from '@jsverse/transloco';
import { appRoutes } from './app.routes';
import {
  authInterceptor,
  ConsoleLogger,
  handleRouteError,
  loadingInterceptor,
  LOGGER,
  NoopLogger,
  TranslationsHttpLoader,
} from '@core';
import { EVENT_MANAGER_PLUGINS } from '@angular/platform-browser';
import { DebounceEventManagerPlugin } from './plugins/debounce-event.plugin';
import { StopEventPlugin } from './plugins/stop-event.plugin';
import { provideStore, provideState } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import {
  appFeatureKey,
  appReducer,
  cartFeatureKey,
  cartReducer,
  userFeatureKey,
  userReducer,
  AppEffects,
  CartEffects,
  UserEffects,
} from '@ngrx';
import { InitializationService } from './services/initialization.service';

// Register locale data globally before configuration initialization
registerLocaleData(localeSk, 'sk-SK');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      appRoutes,
      withViewTransitions(),
      withErrorBoundaries({ onError: handleRouteError }),
    ),
    provideStore(),
    provideState(appFeatureKey, appReducer),
    provideState(cartFeatureKey, cartReducer),
    provideState(userFeatureKey, userReducer),
    provideEffects(AppEffects, CartEffects, UserEffects),
    provideHttpClient(
      withInterceptors([loadingInterceptor, authInterceptor]),
      withInterceptorsFromDi(),
    ),
    provideTransloco({
      config: {
        availableLangs: ['en', 'sk'],
        defaultLang: 'sk',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslationsHttpLoader,
    }),
    {
      provide: EVENT_MANAGER_PLUGINS,
      useClass: DebounceEventManagerPlugin,
      multi: true,
    },
    {
      provide: EVENT_MANAGER_PLUGINS,
      useClass: StopEventPlugin,
      multi: true,
    },
    {
      provide: LOGGER,
      useClass: isDevMode() ? ConsoleLogger : NoopLogger,
    },
    provideAppInitializer(() => {
      const initialService = inject(InitializationService);
      return initialService.main();
    }),
    { provide: LOCALE_ID, useValue: 'sk-SK' },
  ],
};