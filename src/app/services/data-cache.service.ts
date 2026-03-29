import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, shareReplay, tap, timeout } from 'rxjs/operators';
import { SearchItem } from './../models/models';
import { environment } from '../../environment/environment';

type CachePayload = {
  version: string;
  savedAt: number;
  items: SearchItem[];
};

@Injectable({ providedIn: 'root' })
export class DataCacheService {
  private readonly STORAGE_KEY = 'traveller-guide:search-index-cache:v1';
  private readonly VERSION = '1';
  private readonly TTL_MS = 30 * 24 * 60 * 60 * 1000;

  private readonly platformId = inject(PLATFORM_ID);

  // endpoint which returns { items: SearchItem[] }
  private readonly INDEX_URL = environment.siteUrl + '/v1/api/search/all';

  private readonly index$ = new BehaviorSubject<SearchItem[]>([]);
  private preloadOnce$?: Observable<void>;

  constructor(private http: HttpClient) {}

  preload(): Observable<void> {
    if (this.preloadOnce$) return this.preloadOnce$;

    if (!isPlatformBrowser(this.platformId)) {
      this.preloadOnce$ = of(void 0).pipe(shareReplay(1));
      return this.preloadOnce$;
    }

    const cached = this.readFromStorage();
    if (cached && (cached.items?.length ?? 0) > 0) {
      this.index$.next(cached.items);
      this.preloadOnce$ = of(void 0).pipe(shareReplay(1));
      return this.preloadOnce$;
    }

    const req$ = this.http.get<{ items: SearchItem[] }>(this.INDEX_URL).pipe(
      timeout(15000),
      tap((resp) => {
        const items = resp?.items ?? [];

        const withFlags = items.map((x) => ({
          ...x,
          flagUrl: x.countrySlug ? `/assets/flags/${x.countrySlug}-flag-icon.svg` : undefined,
          score: 0,
        }));

        this.index$.next(withFlags);

        this.writeToStorage({
          version: this.VERSION,
          savedAt: Date.now(),
          items: withFlags,
        });
      }),
      map(() => void 0),
      catchError((err) => {
        console.error('Preload search index failed', err);
        return of(void 0);
      }),
      shareReplay(1)
    );

    this.preloadOnce$ = req$;
    return req$;
  }

  getIndex(): Observable<SearchItem[]> {
    return this.index$.asObservable();
  }

  private flagFile(countryName: string): string {
    // "Serbia" -> "serbia-flag-icon.svg"
    const slug = (countryName || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    return `${slug}-flag-icon.svg`;
  }

  private readFromStorage(): CachePayload | null {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return null;

      const payload = JSON.parse(raw) as CachePayload;
      const expired = (Date.now() - (payload.savedAt ?? 0)) > this.TTL_MS;
      const wrongVersion = payload.version !== this.VERSION;

      if (expired || wrongVersion) return null;
      if (!Array.isArray(payload.items)) return null;

      return payload;
    } catch {
      return null;
    }
  }

  private writeToStorage(payload: CachePayload): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }
}
