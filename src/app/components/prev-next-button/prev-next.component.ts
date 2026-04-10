import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, of } from 'rxjs';
import { catchError, distinctUntilChanged, filter, map, switchMap, take, tap } from 'rxjs/operators';

import { ComponentsService } from '../../services/components.service';
import { DataCacheService } from '../../services/data-cache.service';
import { City } from '../../models/domains';

@Component({
  selector: 'app-prev-next',
  standalone: true,
  templateUrl: './prev-next.component.html',
  styleUrls: ['./prev-next.component.css'],
})
export class PrevNextComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(ComponentsService);
  private readonly cache = inject(DataCacheService);

  private sub?: Subscription;

  prevCity?: City;
  nextCity?: City;

  private countrySlug = '';
  private currentCitySlug = '';

  ngOnInit(): void {
    const params$ = this.route.paramMap.pipe(
      map((pm) => ({
        // ✅ kanonski: /attractions/:citySlug (nema countrySlug u ruti)
        citySlug: (pm.get('citySlug') ?? pm.get('cityName') ?? '').trim(),
      })),
      filter((p) => !!p.citySlug),
      distinctUntilChanged((a, b) => a.citySlug === b.citySlug),
      tap((p) => {
        this.currentCitySlug = p.citySlug;
        this.countrySlug = '';
      })
    );

    this.sub = params$
      .pipe(
        // ✅ countrySlug izvučemo na osnovu citySlug (index ili backend)
        switchMap((p) => this.resolveCountrySlug('', p.citySlug)),
        tap((cs) => (this.countrySlug = cs)),
        switchMap((cs) => (cs ? this.service.ensureCitiesInCountryForCountrySlug(cs) : of([] as City[]))),
        tap((cities) => this.computePrevNext(cities)),
        catchError((err) => {
          console.error('[PrevNext] failed', err);
          this.prevCity = undefined;
          this.nextCity = undefined;
          return of([] as City[]);
        })
      )
      .subscribe();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private resolveCountrySlug(countrySlug: string, citySlug: string) {
    if (countrySlug) return of(countrySlug);

    // 1) probaj iz search index cache-a (najbrže i radi i kod direct entry)
    return this.cache.getIndex().pipe(
      take(1),
      map((items) => {
        const hit = (items ?? []).find((x) => x.type === 'city' && x.citySlug === citySlug);
        return (hit?.countrySlug ?? '').trim();
      }),
      switchMap((cs) => {
        if (cs) return of(cs);

        // 2) fallback: pitaj backend za city details
        return this.service.getCityBySlug(citySlug).pipe(
          map((city) => ((city as any)?.countrySlug ?? (city as any)?.country?.slug ?? '').trim()),
          catchError(() => of(''))
        );
      })
    );
  }

  private slugify(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private citySlugOf(c: City): string {
    const anyC: any = c as any;
    return (anyC.slug ?? anyC.citySlug ?? this.slugify(c.name ?? '')).toLowerCase();
  }

  private computePrevNext(cities: City[]): void {
    if (!cities || cities.length === 0) {
      this.prevCity = undefined;
      this.nextCity = undefined;
      return;
    }

    const sorted = [...cities].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'en', { sensitivity: 'base' })
    );

    const cur = (this.currentCitySlug || '').toLowerCase();

    let index = sorted.findIndex((c) => this.citySlugOf(c) === cur);

    // fallback: ako si možda ušao sa slug-om koji je “name slug”, a backend ima drugačije
    if (index === -1) {
      index = sorted.findIndex((c) => this.slugify(c.name || '') === cur);
    }

    if (index === -1) {
      this.prevCity = undefined;
      this.nextCity = undefined;
      return;
    }

    const len = sorted.length;
    this.prevCity = sorted[(index - 1 + len) % len];
    this.nextCity = sorted[(index + 1) % len];
  }

  getCityImage(city?: City): string {
    return city?.foto || '/assets/default-cover.jpg';
  }

onNavigate(city?: City): void {
  const citySlug = (this.citySlugOf(city as any) ?? '').trim();
  if (!citySlug) return;

  this.router.navigateByUrl(this.buildAppUrl(`attractions/${citySlug}`));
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
}
