import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  Observable, map, switchMap, take, tap, of, filter,
  distinctUntilChanged, catchError, finalize, shareReplay
} from 'rxjs';
import { NgxSpinnerComponent, NgxSpinnerService } from 'ngx-spinner';

import { ComponentsService } from '../../services/components.service';
import { DataCacheService } from '../../services/data-cache.service';
import { City } from '../../models/domains';
import { CardComponent } from '../../components/card/card.component';
import { AdBannerComponent } from '../../components/ad-banner/ad-banner.component';
import { Meta, Title } from '@angular/platform-browser';

@Component({
  selector: 'app-country-cities-view',
  standalone: true,
  templateUrl: './country-cities-view.component.html',
  styleUrls: ['./country-cities-view.component.css'],
  imports: [CommonModule, RouterLink, CardComponent, NgxSpinnerComponent,AdBannerComponent],
})
export class CountryCitiesViewComponent implements OnInit {
  cities$!: Observable<City[]>;
  loading = false;
  countrySlug = '';

  private meta = inject(Meta);
  private title = inject(Title);


  private readonly spinner = inject(NgxSpinnerService);
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(ComponentsService);
  private readonly cache = inject(DataCacheService);


  ngOnInit(): void {
  this.cities$ = this.route.paramMap.pipe(
    map((pm) => (pm.get('countrySlug') ?? '').trim()),
    filter((v): v is string => !!v),
    distinctUntilChanged(),

    switchMap((slug) => {
      this.countrySlug = slug;
      this.loading = true;
      this.spinner.show();

      return this.resolveCountryName(slug).pipe(
        take(1),
        tap((countryName) => {
          const name = (countryName || '').trim() || slug;
          this.title.setTitle(`Traveller Guide — Best cities in ${name}`);
          this.meta.updateTag({
            name: 'description',
            content: `Explore the best cities to visit in ${name}. Browse top attractions, city highlights, and travel tips on Traveller Guide.`
          });
        }),
        map(() => slug)
      );
    }),

    switchMap((slug) =>
      this.service.getCitiesByCountrySlug(slug).pipe(
        map((res) => (res ?? []) as City[]),
        tap((cities) => this.service.setCitiesInCountry(slug, cities)),
        catchError((err) => {
          console.error('[CountryCities] getCitiesByCountry ERROR:', err);
          return of([] as City[]);
        }),
        finalize(() => {
          this.loading = false;
          this.spinner.hide();
        })
      )
    ),

    shareReplay({ bufferSize: 1, refCount: true })
  );
}



  cityRouteSlug(city: City): string {
    return (city.slug && String(city.slug).trim()) ? String(city.slug).trim() : this.toCitySlug(city.name);
  }

  citySubtitle(city: City): string {
    const n = city.attraction_count ?? 0;
    return `${n} attractions`;
  }

  private resolveCountryName(raw: string): Observable<string> {
    const key = (raw || '').trim();

    return this.cache.getIndex().pipe(
      take(1),
      map((items) => {
        const hit =
          (items ?? []).find((x) => x.type === 'country' && x.countrySlug === key) ??
          (items ?? []).find((x) => x.countrySlug === key);

        return (hit?.title || hit?.countryName || key);
      })
    );
  }

  toCitySlug(name: string | null | undefined): string {
    return (name || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  seoTitleCity(city: string, country?: string) {
  return country
    ? `Best things to do in ${city}, ${country} | Traveller Guide`
    : `Best things to do in ${city} | Traveller Guide`;
}

seoAltCity(city: string, country?: string) {
  return country
    ? `${city}, ${country} – top attractions and things to do`
    : `${city} – top attractions and things to do`;
}
}
