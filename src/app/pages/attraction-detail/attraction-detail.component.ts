import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT, CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, Inject, OnInit, PLATFORM_ID, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { Observable, combineLatest, of } from 'rxjs';
import {
  catchError,
  distinctUntilChanged,
  filter,
  finalize,
  map,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ComponentsService } from '../../services/components.service';
import { JsonLdService } from '../../services/json-ld.service';

import { City } from '../../models/domains';
import { AdBannerComponent } from '../../components/ad-banner/ad-banner.component';
import { environment } from '../../../environment/environment';
import { applyBasicSeo } from '../../seo/seo-apply';
import { buildSeoPath, buildSeoUrl } from '../../seo/seo-path';
import { getSeoEntry } from '../../seo/seo-registry';
import { TgLinkDirective } from "../../seo/tg-link.directive";
import { logApiError } from '../../api/api-error';

@Component({
  selector: 'app-attraction-detail',
  standalone: true,
  imports: [CommonModule, AdBannerComponent, TgLinkDirective],
  templateUrl: './attraction-detail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./attraction-detail.component.css'],
})
export class AttractionDetailComponent implements OnInit {
  city$!: Observable<City | null>;

  citySlug = '';
  attractionSlug = '';

  selectedAttraction: any | null = null;
  relatedAttractions: any[] = [];

  loading = false;
  fakeArray = new Array(5);

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private service: ComponentsService,
    private route: ActivatedRoute,
    private spinner: NgxSpinnerService,
    private jsonLd: JsonLdService,
    private title: Title,
    private meta: Meta,
    @Inject(PLATFORM_ID) private platformId: object,
    @Inject(DOCUMENT) private document: Document
  ) {}

  ngOnInit(): void {
    const citySlug$ = this.route.paramMap.pipe(
      map((pm) => (pm.get('citySlug') ?? '').trim()),
      filter(Boolean),
      distinctUntilChanged(),
      tap((slug) => (this.citySlug = slug))
    );

    const attractionSlug$ = this.route.paramMap.pipe(
      map((pm) => (pm.get('attractionSlug') ?? '').trim()),
      filter(Boolean),
      distinctUntilChanged(),
      tap((slug) => (this.attractionSlug = slug))
    );

    this.city$ = citySlug$.pipe(
      tap(() => {
        this.loading = true;
        this.spinner.show();
      }),
      switchMap((slug) =>
        this.service.getAttractionsByCitySlug(slug).pipe(
          map((cities) => {
            const city = Array.isArray(cities) ? cities[0] : cities;
            return city ?? null;
          }),
          catchError((err) => {
            logApiError('attraction-detail.city-attractions', err);
            return of(null);
          }),
          finalize(() => {
            this.loading = false;
            this.spinner.hide();
          })
        )
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    );

    combineLatest([this.city$, attractionSlug$])
      .pipe(
        tap(([city, attractionSlug]) => {
          this.selectedAttraction = this.findAttraction(city, attractionSlug);

          this.relatedAttractions = (city?.attractions ?? []).filter(
            (a: any) => (a?.slug ?? '').trim() !== attractionSlug
          );

          this.applySeo(city);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  getImageSrc(foto: string | null | undefined): string {
    return foto && this.hasValidImageExtension(foto)
      ? foto
      : '/assets/traveller-guide-logo.svg';
  }

  getCoverImage(foto: string | null | undefined): string {
    return foto && this.hasValidImageExtension(foto)
      ? foto
      : '/assets/default-cover.jpg';
  }

  trackSlug = (_: number, item: { slug?: string | null; name?: string | null }) =>
    (item?.slug ?? item?.name ?? '').toString();

  stripHtml(value: string | null | undefined): string {
    return (value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  onImgError(e: Event, fallback: string): void {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;
    if (img.dataset['fallbackApplied'] === '1') return;

    img.dataset['fallbackApplied'] = '1';
    img.src = fallback;
  }

  onPlaceError(e: Event): void {
    this.onImgError(e, '/assets/traveller-guide-logo.svg');
  }

  onRelatedImageError(e: Event): void {
    this.onImgError(e, '/assets/traveller-guide-logo.svg');
  }

  private hasValidImageExtension(foto: string): boolean {
    const lower = (foto || '').toLowerCase();
    return (
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png') ||
      lower.endsWith('.webp') ||
      lower.endsWith('.avif')
    );
  }

  private findAttraction(city: City | null, slug: string): any | null {
    const s = (slug || '').trim();
    if (!s || !city?.attractions || !Array.isArray(city.attractions)) return null;
    return city.attractions.find((a: any) => (a?.slug ?? '').trim() === s) ?? null;
  }

private applySeo(city: City | null): void {
  if (!city?.name || !this.selectedAttraction?.name || !this.citySlug || !this.attractionSlug) {
    return;
  }

  const path = buildSeoPath(`/attractions/${this.citySlug}/${this.attractionSlug}`);
  const cityPath = buildSeoPath(`/attractions/${this.citySlug}`);
  const canonical = buildSeoUrl(path);
  const cityUrl = buildSeoUrl(cityPath);

  const entry = getSeoEntry(path);

  const fallbackTitle = `${this.selectedAttraction.name} in ${city.name} | Traveller Guide`;
  const fallbackDescription =
    `Discover ${this.selectedAttraction.name} in ${city.name}. Find highlights, practical information, and more places to visit nearby.`;

  const pageTitle = entry?.title ?? fallbackTitle;
  const desc = entry?.description ?? fallbackDescription;

  const img = this.selectedAttraction?.foto
    ? this.getCoverImage(this.selectedAttraction.foto)
    : this.getCoverImage(city.foto);

  applyBasicSeo(this.title, this.meta, pageTitle, desc, canonical, img, 'article');
  this.setCanonicalUrl(canonical);

  this.jsonLd.setJsonLd('page', {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: this.selectedAttraction.name,
    url: canonical,
    image: img ? [img] : undefined,
    description: desc,
    isPartOf: {
      '@type': 'City',
      name: city.name,
      url: cityUrl,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: city.name,
      addressCountry: city.country?.name || undefined,
    },
  });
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

    private buildSeoUrl(path: string): string {
    const base = environment.siteUrl.replace(/\/+$/, '');
    const cleanPath = (path || '')
      .split('?')[0]
      .split('#')[0]
      .replace(/^\/+|\/+$/g, '');

    return cleanPath ? `${base}/${cleanPath}/` : `${base}/`;
  }
}
