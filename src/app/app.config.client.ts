// app/app.config.client.ts
import { ApplicationConfig, importProvidersFrom, inject, provideAppInitializer } from '@angular/core';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptorsFromDi } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withPreloading, PreloadAllModules } from '@angular/router';
import { routes } from './routes/app.routes';

import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { NgxSpinnerModule } from 'ngx-spinner';
import { NgOptimizedImage } from '@angular/common';

import { catchError, firstValueFrom, of } from 'rxjs';
import { DataCacheService } from './services/data-cache.service';
import { provideAnimations } from '@angular/platform-browser/animations';
import { CategorySeedStoreService } from './services/category-seed-store.service';

// ✅ pokreni preload čim app krene
export function preloadNamesFactory(cache: DataCacheService) {
  return () => firstValueFrom(cache.preload());
  // Ako NE želiš da blokira bootstrap, onda umjesto gore:
  // return () => { cache.preload().subscribe(); };
}

export const clientConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withPreloading(PreloadAllModules),
    ),
    provideAnimations(),
    provideAppInitializer(() => {
    const cache = inject(DataCacheService);
    cache.preload().subscribe();
    return Promise.resolve();
  }),
    provideClientHydration(withNoIncrementalHydration()),
    importProvidersFrom(NgOptimizedImage),
    provideHttpClient(withFetch(), withInterceptorsFromDi()),
    importProvidersFrom(FormsModule, MatTabsModule, NgxSpinnerModule),
  ],
};
