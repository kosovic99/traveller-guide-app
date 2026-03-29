import { Injectable } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { BehaviorSubject, Observable, catchError, of, shareReplay, tap } from "rxjs";
import type { CategorySeedResponse } from "../models/category-seed";
import { Category, City } from "../models/domains";
import { environment } from "../../environment/environment";

@Injectable({ providedIn: "root" })
export class CategorySeedStoreService {
  // ✅ promijeni po potrebi (ili prebaci u environment)
  private readonly baseUrl = environment.siteUrl + '/v1/api';

  readonly categories$ = new BehaviorSubject<Category[]>([]);
  readonly loaded$ = new BehaviorSubject<boolean>(false);

  private countriesOnce$?: Observable<CategorySeedResponse>;

  private citiesById = new Map<number, City>();
  private categoryIds = new Map<string, number[]>();

  // home “top 24 random”
  private topSubjects = new Map<string, BehaviorSubject<City[]>>();

  constructor(private http: HttpClient) {}

  loadCategorySeed(top = 24): Observable<CategorySeedResponse> {
    if (this.countriesOnce$) return this.countriesOnce$;

    const params = new HttpParams().set("entity", "city").set("top", String(top));

    this.countriesOnce$ = this.http
      .get<CategorySeedResponse>(`${this.baseUrl}/categories`, { params })
      .pipe(
        tap((res) => this.hydrate(res)),
        catchError((err) => {
          console.error("[categories] load failed", err);
          this.categories$.next([]);
          this.loaded$.next(true);
          return of({
            meta: { entity: "city", top, categories_count: 0, cities_count: 0, links_count: 0 },
            categories: [],
            citiesById: {},
            categoryCityIds: {},
            categoryMeta: {},
          } as CategorySeedResponse);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );

    return this.countriesOnce$;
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

    // fill top section
    const top = res.meta?.top ?? 24;
    for (const c of res.categories ?? []) {
      this.ensureTopCities(c.slug, top, 120);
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
