import { catchError, finalize, of, tap } from 'rxjs';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, inject, NgZone, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';

import { ExploreBlock, ExploreByCategoryComponent, ExploreItemRef } from '../components/explore-by-category/explore-by-category.component';
import { CategorySeedStoreService } from '../services/category-seed-store.service';
import { HeaderSearchComponent } from '../components/search-component/search-component.component'; // <-- ako ti je putanja druga, prilagodi
import { SearchItem } from '../models/models';
import { EuropeMapComponent } from '../components/europe-interactive-map/europe-map.component';
import { AdBannerComponent } from '../components/ad-banner/ad-banner.component';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  standalone: true,
  imports: [EuropeMapComponent, ExploreByCategoryComponent,AdBannerComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class HomeComponent implements OnInit {
  loading?: boolean;
  exploreBlocks: ExploreBlock[] = [];
  readonly isDesktop900 = signal(false);

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);
  private readonly router = inject(Router);

  constructor(
    private seedStore: CategorySeedStoreService,
    private spinner: NgxSpinnerService
  ) {
    if (!isPlatformBrowser(this.platformId)) return;

    const mql = window.matchMedia('(min-width: 900px)');

    const set = (matches: boolean) => {
      // garantuje UI update i u nekim “zoneless” setup-ovima
      this.zone.run(() => this.isDesktop900.set(matches));
    };

    set(mql.matches);

    const handler = (e: MediaQueryListEvent) => set(e.matches);

    if (mql.addEventListener) mql.addEventListener('change', handler);
    else (mql as any).addListener(handler);

    this.destroyRef.onDestroy(() => {
      if (mql.removeEventListener) mql.removeEventListener('change', handler);
      else (mql as any).removeListener(handler);
    });

  }

  ngOnInit(): void {
    this.spinner.show();
    this.loading = true;

    this.seedStore.loadCategorySeed(24).pipe(
      catchError(() => of(null)),
      tap((seed) => {
        const cats = seed?.categories ?? [];
        this.exploreBlocks = cats.map(c => ({
          key: c.slug,
          title: c.name,
          subtitle: this.subtitleFor(c.slug),
          tone: this.toneFor(c.slug),
        }));
      }),
      finalize(() => {
        this.loading = false;
        this.spinner.hide();
      })
    ).subscribe();
  }

goToCategory(categorySlug: string): void {
  const slug = (categorySlug ?? '').trim();
  if (!slug) return;

  this.router.navigateByUrl(this.buildAppUrl(`categories/${slug}`));
}

onExploreItem(it: ExploreItemRef): void {
  if (!it) return;

  if (it.kind === 'city') {
    const citySlug = (it.slug ?? '').trim();
    if (!citySlug) return;

    this.router.navigateByUrl(this.buildAppUrl(`attractions/${citySlug}`));
    return;
  }
}
private buildAppUrl(
  path: string,
  queryParams?: Record<string, string | number | boolean | null | undefined>
): string {
  const cleanPath = (path || '')
    .split('?')[0]
    .split('#')[0]
    .replace(/^\/+|\/+$/g, '');

  const finalPath = cleanPath ? `/${cleanPath}/` : '/';

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(queryParams ?? {})) {
    if (value === undefined || value === null) continue;

    const str = String(value).trim();
    if (!str) continue;

    params.set(key, str);
  }

  const qs = params.toString();
  return qs ? `${finalPath}?${qs}` : finalPath;
}

onSearchSelected(item: SearchItem): void {
  if (!item) return;

  if (item.type === 'country' && item.countrySlug) {
    this.router.navigateByUrl(this.buildAppUrl(`cities/${item.countrySlug}`));
    return;
  }

  if (item.type === 'city' && item.citySlug) {
    this.router.navigateByUrl(this.buildAppUrl(`attractions/${item.citySlug}`));
    return;
  }

  if (item.type === 'attraction' && item.citySlug && item.attractionSlug) {
    this.router.navigateByUrl(
      this.buildAppUrl(`attractions/${item.citySlug}/${item.attractionSlug}`)
    );
  }
}

  private toneFor(slug: string): ExploreBlock['tone'] {
    const s = (slug || '').toLowerCase();
    const map: Record<string, ExploreBlock['tone']> = {
      'city-breaks': 'orange',
      'beach-islands': 'blue',
      'food-drink': 'amber',
      'culture': 'violet',
      'nature': 'emerald',
      'wellness': 'teal',
      'adventure': 'indigo',
      'budget': 'green',
      'romance': 'red',
      'family': 'green',
    };
    return map[s] ?? 'slate';
  }

  private subtitleFor(slug: string): string {
    const s = (slug || '').toLowerCase();
    const map: Record<string, string> = {
      'city-breaks': 'Short getaways for 2–4 days.',
      'beach-islands': 'Sea views, swims, island energy.',
      'food-drink': 'Markets, local plates, wine bars.',
      'culture': 'Museums, classics, old towns.',
      'nature': 'Lakes, mountains, trails.',
      'wellness': 'Spa vibes, slow mornings, calm days.',
      'adventure': 'Hikes, heights, big day trips.',
      'budget': 'Good value, lots to do.',
      'romance': 'Sunsets, old towns, slow walks.',
      'family': 'Easy days, parks, kid-friendly.',
    };
    return map[s] ?? '';
  }
}
