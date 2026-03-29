import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, retry, tap, of, map } from 'rxjs';
import { City, Country } from '../models/domains';
import { environment } from '../../environment/environment';

// ---- API types (categories) ----
export type ApiCategory = {
  id: number;
  slug: string;
  name: string;
  sort_order: number;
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

  private baseUrl = environment.siteUrl + '/v1/api';

  constructor(private httpClient: HttpClient) {}

  // ---- COUNTRIES ----
  getCountriesList(): Observable<Country[]> {
    return this.httpClient.get<Country[]>(`${this.baseUrl}/countries`).pipe(retry(1));
  }

  // ---- CITIES ----
  getCitiesByCountrySlug(countrySlug: string): Observable<City[]> {
    const encoded = encodeURIComponent(countrySlug);
    return this.httpClient.get<City[]>(`${this.baseUrl}/countries/${encoded}/cities`).pipe(retry(1));
  }

  getCityBySlug(citySlug: string): Observable<City> {
    const encoded = encodeURIComponent(citySlug);
    return this.httpClient.get<City>(`${this.baseUrl}/cities/${encoded}`).pipe(retry(1));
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
    const encoded = encodeURIComponent(citySlug);
    return this.httpClient.get<City[]>(`${this.baseUrl}/cities/${encoded}/attractions`).pipe(retry(1));
  }

    // ---- CATEGORIES ----
  getCategories(): Observable<ApiCategory[]> {
    return this.httpClient.get<ApiCategory[]>(`${this.baseUrl}/categories`).pipe(retry(1));
  }

  getCitiesByCategorySlug(
    categorySlug: string,
    page = 1,
    perPage = 20,
    featured = false
  ): Observable<NormalizedCategoryCities> {
    const encoded = encodeURIComponent(categorySlug);

    let params = new HttpParams()
      .set('page', String(page))
      .set('per_page', String(perPage));

    if (featured) params = params.set('featured', '1');

    return this.httpClient
      .get<ApiCategoryCitiesResponse>(`${this.baseUrl}/categories/${encoded}/cities`, { params })
      .pipe(
        retry(1),
        map((res) => {
          // normalize category object
          const categoryObj =
            typeof res.category === 'string'
              ? { slug: res.slug ?? categorySlug, name: res.category }
              : res.category ?? { slug: categorySlug, name: categorySlug };

          // normalize items array
          const raw = (res.data ?? res.items ?? []) as ApiCategoryCity[];

          const meta: ApiPaginationMeta =
            res.meta ??
            ({
              current_page: page,
              per_page: perPage,
              last_page: Math.max(1, Math.ceil((res.count ?? raw.length) / perPage)),
              total: res.count ?? raw.length,
              has_more_pages: (res.count ?? raw.length) > page * perPage,
            } as ApiPaginationMeta);

          const data = raw.map((x) => {
            const cityName = (x.city_name ?? x.city ?? '').trim();
            const citySlug = (x.city_slug ?? '').trim();
            const countryName = (x.country_name ?? '').trim();
            const countrySlug = (x.country_slug ?? '').trim();

            return {
              cityName,
              citySlug,
              countryName,
              countrySlug,
              foto: (x.foto ?? null) as string | null,
              score: Number(x.score ?? 0),
              isFeatured: Number(x.is_featured ?? 0) === 1,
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
