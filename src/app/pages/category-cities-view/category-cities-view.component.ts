import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, switchMap, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';

import { CategorySeedStoreService } from '../../services/category-seed-store.service';
import { CardComponent } from '../../components/card/card.component';
import { City } from '../../models/domains';
import { AdBannerComponent } from '../../components/ad-banner/ad-banner.component';
import { environment } from '../../../environment/environment';
import { buildSeoPath, buildSeoUrl } from '../../seo/seo-path';
import { getSeoEntry } from '../../seo/seo-registry';
import { applyBasicSeo } from '../../seo/seo-apply';

type VmItem = {
  id: number;
  title: string;
  subtitle: string;
  slug: string;
  countrySlug?: string;
  flag?: string | null;
  attractionCount?: number | null;
  imageSrc?: string | null;
};

@Component({
  selector: 'app-category-cities-view',
  standalone: true,
  imports: [CommonModule, CardComponent, AdBannerComponent, RouterLink],
  templateUrl: './category-cities-view.component.html',
})
export class CategoryCitiesViewComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly seed = inject(CategorySeedStoreService);
  private readonly destroyRef = inject(DestroyRef);

  // SEO
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  categorySlug = '';
  categoryName = '';

  loading = true;
  loadingMore = false;

  showingAll = false;

  page = 1;
  perPage = 48;

  total = 0;
  items: VmItem[] = [];

  private readonly mobileCols = 2;
  private readonly mobileRowsPerAd = 15;

  constructor() {
    this.route.paramMap
      .pipe(
        map((pm) => (pm.get('categorySlug') ?? '').trim()),
        distinctUntilChanged(),

        tap((slug) => {
          this.categorySlug = slug;
          this.categoryName = '';
          this.page = 1;
          this.items = [];
          this.total = 0;

          this.loading = true;
          this.loadingMore = false;
          this.showingAll = false;
        }),

        switchMap(() => this.seed.loadCategorySeed(24)),

        tap(() => {
          this.categoryName = this.seed.getCategoryName(this.categorySlug);
          this.total = this.seed.total(this.categorySlug);

          this.loadFirstPageOnly();

          this.loading = false;

          //  SEO apply
          this.applySeo();
        }),

        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  private applySeo(): void {
    const name = (this.categoryName || this.categorySlug).trim();
    const total = this.total || 0;

    const path = buildSeoPath(`/categories/${this.categorySlug}`);
    const canonical = buildSeoUrl(path);
    const entry = getSeoEntry(path);

    const fallbackTitle = `Best cities for ${name} (${total}) | Traveller Guide`;
    const fallbackDescription =
      `Explore ${total} cities in the ${name} category. Discover top attractions and the best things to do with Traveller Guide.`;

    const pageTitle = entry?.title ?? fallbackTitle;
    const desc = entry?.description ?? fallbackDescription;

    applyBasicSeo(this.title, this.meta, pageTitle, desc, canonical, environment.siteUrl + '/assets/logo.png', 'website');
    this.setCanonicalUrl(canonical);
  }

  private setCanonicalUrl(url: string): void {
    const head = this.document.head;
    if (!head) return;

    let link = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private loadFirstPageOnly(): void {
    this.items = [];
    this.page = 1;

    const first = this.seed.getPage(this.categorySlug, 1, this.perPage);
    this.items = this.dedupeById(first.map((c) => this.toVm(c)));

    this.total = this.seed.total(this.categorySlug);
    this.page = 2;
  }

  get canShowAll(): boolean {
    if (this.showingAll) return false;
    if (this.total <= 0) return false;
    return this.items.length < this.total;
  }

  showAll(): void {
    if (!this.categorySlug) return;

    this.loadingMore = true;

    const all = this.seed.getAll(this.categorySlug);
    const mapped = all.map((c) => this.toVm(c));

    this.items = this.dedupeById(mapped);
    this.total = this.items.length;

    this.showingAll = true;
    this.loadingMore = false;
  }

  loadMore(): void {
    if (!this.categorySlug) return;
    if (this.showingAll) return;

    this.loadingMore = true;

    const next = this.seed.getPage(this.categorySlug, this.page, this.perPage);
    const mapped = next.map((c) => this.toVm(c));

    const seen = new Set(this.items.map((x) => x.id));
    for (const m of mapped) {
      if (!seen.has(m.id)) this.items.push(m);
    }

    this.page += 1;
    this.loadingMore = false;

    this.total = this.seed.total(this.categorySlug);
  }

  showInlineAdAfter(index: number): boolean {
    const everyItems = this.mobileCols * this.mobileRowsPerAd;
    const n = index + 1;
    return n > 0 && n % everyItems === 4;
  }

  cityRoute(it: VmItem): string[] {
    return ['/attractions', it.slug];
  }

openCity(it: VmItem): void {
  const citySlug = (it?.slug ?? '').trim();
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

  track = (_: number, it: VmItem) => it.id;

  private dedupeById(list: VmItem[]): VmItem[] {
    const map = new Map<number, VmItem>();
    for (const it of list) map.set(it.id, it);
    return Array.from(map.values());
  }

  private toVm(c: City): VmItem {
    const anyC = c as any;

    return {
      id: anyC.id,
      title: anyC.name,
      subtitle: anyC.country?.name ?? anyC.country_name ?? '',
      slug: anyC.slug,
      countrySlug: anyC.country?.slug ?? anyC.country_slug ?? undefined,
      flag: anyC.country?.flag ?? null,
      attractionCount: anyC.attraction_count ?? null,
      imageSrc: anyC.foto ?? null,
    };
  }

  private buildSeoUrl(path: string): string {
    const base = environment.siteUrl.replace(/\/+$/, '');
    const cleanPath = (path || '')
      .split('?')[0]
      .split('#')[0]
      .replace(/^\/+|\/+$/g, '');

    return cleanPath ? `${base}/${cleanPath}/` : `${base}/`;
  }
}
