import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable, catchError, of, shareReplay, tap } from "rxjs";
import { map } from "rxjs/operators";
import type { CategorySeedResponse } from "../models/category-seed";
import { Category, City } from "../models/domains";
import { TravellerGuideApiClient } from "../api/traveller-guide-api.client";
import { toCategorySeed } from "../api/traveller-guide-api.mappers";
import { logApiError } from "../api/api-error";

@Injectable({ providedIn: "root" })
export class CategorySeedStoreService {
  readonly categories$ = new BehaviorSubject<Category[]>([]);
  readonly loaded$ = new BehaviorSubject<boolean>(false);

  private readonly seedRequests = new Map<number, Observable<CategorySeedResponse>>();

  private citiesById = new Map<number, City>();
  private categoryIds = new Map<string, number[]>();

  // home “top 24 random”
  private topSubjects = new Map<string, BehaviorSubject<City[]>>();

  constructor(private api: TravellerGuideApiClient) {}

  loadCategorySeed(top = 24): Observable<CategorySeedResponse> {
    const normalizedTop = Math.max(1, Math.floor(top || 24));
    const cached = this.seedRequests.get(normalizedTop);
    if (cached) return cached;

    const request$ = this.api
      .getCategories("city", normalizedTop)
      .pipe(
        map((res) => toCategorySeed(res, normalizedTop)),
        tap((res) => this.hydrate(res)),
        catchError((err) => {
          logApiError("categories.load", err);
          this.categories$.next([]);
          this.loaded$.next(true);
          return of({
            meta: {
              entity: "city",
              top: normalizedTop,
              categories_count: 0,
              cities_count: 0,
              links_count: 0,
              categoriesCount: 0,
              citiesCount: 0,
              linksCount: 0,
            },
            categories: [],
            citiesById: {},
            categoryCityIds: {},
            categoryMeta: {},
          } as CategorySeedResponse);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );

    this.seedRequests.set(normalizedTop, request$);
    return request$;
  }

  ensureTopCities(categorySlug: string, top = 24, pool = 120): void {
    const slug = (categorySlug || "").trim();
    if (!slug) return;

    const subj = this.ensureTopSubject(slug);
    if (subj.value?.length) return;
    const ids = this.categoryIds.get(slug) ?? [];
    const bestPool = ids.slice(0, Math.min(pool, ids.length));

    const sampled = this.sampleIds(bestPool, Math.min(top, bestPool.length));
    const cities = sampled.map((id) => this.citiesById.get(id)!).filter(Boolean);

    subj.next(cities);
  }

  topCities$(categorySlug: string): Observable<City[]> {
    return this.ensureTopSubject(categorySlug).asObservable();
  }

  refreshTopCities(categorySlug: string, top = 24, pool = 120): void {
    const slug = (categorySlug || "").trim();
    if (!slug) return;

    const ids = this.categoryIds.get(slug) ?? [];
    const bestPool = ids.slice(0, Math.min(pool, ids.length));
    const sampled = this.sampleIds(bestPool, Math.min(top, bestPool.length));
    const cities = sampled.map((id) => this.citiesById.get(id)!).filter(Boolean);

    this.ensureTopSubject(slug).next(cities);
  }

  getPage(categorySlug: string, page: number, perPage: number): City[] {
    const slug = (categorySlug || "").trim();
    const ids = this.categoryIds.get(slug) ?? [];

    const p = Math.max(1, page);
    const size = Math.max(1, perPage);

    const start = (p - 1) * size;
    return ids
      .slice(start, start + size)
      .map((id) => this.citiesById.get(id)!)
      .filter(Boolean);
  }

  getAll(categorySlug: string): City[] {
  const slug = (categorySlug || "").trim();
  const ids = this.categoryIds.get(slug) ?? [];
  return ids.map((id) => this.citiesById.get(id)!).filter(Boolean);
}

  total(categorySlug: string): number {
    const slug = (categorySlug || "").trim();
    return (this.categoryIds.get(slug) ?? []).length;
  }

  getCategoryName(slug: string): string {
    const s = (slug || "").trim().toLowerCase();
    const c = this.categories$.value.find(x => x.slug?.toLowerCase() === s);
    return c?.name ?? slug;
  }

  // ---------------- private ----------------

  private hydrate(res: CategorySeedResponse): void {
    this.categories$.next(res.categories ?? []);

    this.citiesById.clear();
    for (const [k, v] of Object.entries(res.citiesById ?? {})) {
      this.citiesById.set(Number(k), v);
    }

    this.categoryIds.clear();
    for (const [slug, ids] of Object.entries(res.categoryCityIds ?? {})) {
      // safety dedupe
      const uniq = Array.from(new Set((ids ?? []).map(Number))).filter(n => Number.isFinite(n));
      this.categoryIds.set(slug, uniq);
    }

    // Refresh existing subjects too, so a later top=24 load replaces earlier smaller samples.
    const top = res.meta?.top ?? 24;
    for (const c of res.categories ?? []) {
      this.refreshTopCities(c.slug, top, 120);
    }

    this.loaded$.next(true);
  }

  private ensureTopSubject(categorySlug: string): BehaviorSubject<City[]> {
    const slug = (categorySlug || "").trim();
    let s = this.topSubjects.get(slug);
    if (!s) {
      s = new BehaviorSubject<City[]>([]);
      this.topSubjects.set(slug, s);
    }
    return s;
  }

  private sampleIds(input: number[], take: number): number[] {
    const arr = [...input];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(0, take);
  }
}
