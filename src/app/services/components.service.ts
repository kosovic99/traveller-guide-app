import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, retry, tap, of, map } from 'rxjs';
import { Category, City, Country } from '../models/domains';
import { TravellerGuideApiClient } from '../api/traveller-guide-api.client';
import { toAttraction, toCategory, toCity, toCountry } from '../api/traveller-guide-api.mappers';
import type { ApiCategorySeedDto } from '../api/traveller-guide-api.types';

// ---- API types (categories) ----
export type ApiCategory = {
  id?: number;
  slug: string;
  name: string;
  sort_order: number;
  sortOrder?: number;
};

export type ApiCategoryCity = {
  city_name?: string;        // paginated shape
  city_slug?: string;
  country_name?: string;
  country_slug?: string;
  foto?: string | null;
  score?: number;
  is_featured?: number;

  // legacy/fallback (ako vraćaš "city" umesto "city_name")
  city?: string;
  category?: string;
};

export type ApiPaginationMeta = {
  current_page: number;
  per_page: number;
  last_page: number;
  total: number;
  has_more_pages: boolean;
};

export type ApiCategoryCitiesResponse = {
  category: { slug: string; name: string } | string;
  slug?: string; // legacy
  data?: ApiCategoryCity[];
  items?: ApiCategoryCity[]; // legacy
  meta?: ApiPaginationMeta;
  count?: number; // legacy
};

export type NormalizedCategoryCities = {
  category: { slug: string; name: string };
  data: Array<{
    cityName: string;
    citySlug: string;
    countryName: string;
    countrySlug: string;
    foto: string | null;
    score: number;
    isFeatured: boolean;
  }>;
  meta: ApiPaginationMeta;
};

@Injectable({ providedIn: 'root' })
export class ComponentsService {
  public behaviorCountries$ = new BehaviorSubject<Country[]>([]);
  public homeFilter$ = new BehaviorSubject<Country[]>([]);
  public citiesInCountry$ = new BehaviorSubject<City[]>([]);

  private citiesInCountryCountrySlug = '';

  constructor(private api: TravellerGuideApiClient) {}

  // ---- COUNTRIES ----
  getCountriesList(): Observable<Country[]> {
    return this.api.getCountries().pipe(map((countries) => countries.map(toCountry)), retry(1));
  }

  getCountryBySlug(countrySlug: string): Observable<Country> {
    return this.api.getCountryBySlug(countrySlug).pipe(map(toCountry), retry(1));
  }

  // ---- CITIES ----
  getCitiesByCountrySlug(countrySlug: string): Observable<City[]> {
    return this.api.getCitiesByCountry(countrySlug).pipe(map((cities) => cities.map(toCity)), retry(1));
  }

  getCityBySlug(citySlug: string): Observable<City> {
    return this.api.getCityDetail(citySlug).pipe(map(toCity), retry(1));
  }

  ensureCitiesInCountryForCountrySlug(countrySlug: string): Observable<City[]> {
    const key = (countrySlug || '').trim().toLowerCase();
    const current = this.citiesInCountry$.value;

    if (key && this.citiesInCountryCountrySlug === key && current?.length) {
      return of(current);
    }

    return this.getCitiesByCountrySlug(countrySlug).pipe(
      tap((cities) => this.setCitiesInCountry(countrySlug, cities))
    );
  }

  setCitiesInCountry(countrySlug: string, cities: City[]): void {
    this.citiesInCountryCountrySlug = (countrySlug || '').trim().toLowerCase();
    this.citiesInCountry$.next(cities ?? []);
  }

  // ---- ATTRACTIONS ----
  getAttractionsByCitySlug(citySlug: string): Observable<City[]> {
    return this.api.getAttractionsByCity(citySlug).pipe(
      map((city) => [toCity(city)]),
      retry(1)
    );
  }

  getAttractionBySlug(citySlug: string, attractionSlug: string) {
    return this.api.getAttractionDetail(citySlug, attractionSlug).pipe(map(toAttraction), retry(1));
  }

    // ---- CATEGORIES ----
  getCategories(): Observable<ApiCategory[]> {
    return this.api.getCategories('city').pipe(
      map((res) =>
        (res.categories ?? []).map((category) => {
          const mapped = toCategory(category);
          return {
            ...mapped,
            sort_order: mapped.sortOrder ?? 0,
          };
        })
      ),
      retry(1)
    );
  }

  getCitiesByCategorySlug(
    categorySlug: string,
    page = 1,
    perPage = 20,
    featured = false
  ): Observable<NormalizedCategoryCities> {
    return this.api
      .getCategories('city', Math.max(perPage, 120))
      .pipe(
        retry(1),
        map((res) => {
          const payload = res as ApiCategorySeedDto;
          const category = (payload.categories ?? []).find((item) => item.slug === categorySlug);
          const ids = payload.categoryCityIds?.[categorySlug] ?? [];
          const start = Math.max(0, page - 1) * perPage;
          const pageIds = ids.slice(start, start + perPage);
          const raw = pageIds
            .map((id) => payload.citiesById?.[String(id)])
            .filter((city): city is NonNullable<typeof city> => Boolean(city));

          const categoryObj = {
            slug: category?.slug ?? categorySlug,
            name: category?.name ?? categorySlug,
          };

          const meta: ApiPaginationMeta =
            ({
              current_page: page,
              per_page: perPage,
              last_page: Math.max(1, Math.ceil(ids.length / perPage)),
              total: ids.length,
              has_more_pages: ids.length > page * perPage,
            } as ApiPaginationMeta);

          const data = raw.map((x) => {
            const cityName = (x.name ?? '').trim();
            const citySlug = (x.slug ?? '').trim();
            const countryName = (x.countryName ?? '').trim();
            const countrySlug = (x.countrySlug ?? '').trim();

            return {
              cityName,
              citySlug,
              countryName,
              countrySlug,
              foto: (x.foto ?? null) as string | null,
              score: 0,
              isFeatured: featured,
            };
          });

          return { category: categoryObj, data, meta };
        })
      );
  }

  //not used yet, but can be useful for preloading images in category pages
  prefetchImages(urls: Array<string | null | undefined>, max = 24): void {
    if (typeof window === 'undefined') return;
    const list = urls.filter(Boolean).slice(0, max) as string[];
    for (const u of list) {
      const img = new Image();
      img.decoding = 'async';
      img.loading = 'eager';
      img.src = u;
    }
  }
}
