import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT, isPlatformBrowser, CommonModule } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID, DestroyRef, inject, NgZone } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';

import { Observable, of } from 'rxjs';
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

import { PrevNextComponent } from '../../components/prev-next-button/prev-next.component';
import { CustomSwiperComponent } from '../../components/custom-swiper-component/custom-swiper.component';
import { City } from '../../models/domains';
import { AdBannerComponent } from '../../components/ad-banner/ad-banner.component';
import { JsonLdService } from '../../services/json-ld.service';
import { environment } from '../../../environment/environment';

@Component({
  selector: 'app-attraction-view',
  templateUrl: './attraction-view.component.html',
  styleUrls: ['./attraction-view.component.css'],
  standalone: true,
  imports: [CommonModule, PrevNextComponent, CustomSwiperComponent, AdBannerComponent, RouterLink],
})
export class AttractionViewComponent implements OnInit {
  viewMode: 'list' | 'carousel' = 'list';

  city$!: Observable<City | null>;
  citySlug = '';

  fakeArray = new Array(5);

  loading = false;
  attractionsLength = 0;
  cityTitle = '';

  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);

  constructor(
    private service: ComponentsService,
    private route: ActivatedRoute,
    private spinner: NgxSpinnerService,
    private jsonLd: JsonLdService,
    @Inject(PLATFORM_ID) private platformId: object,
    private title: Title,
    private meta: Meta,
    @Inject(DOCUMENT) private document: Document
  ) {}

  ngOnInit(): void {
    const citySlug$ = this.route.paramMap.pipe(
      map((pm) => (pm.get('citySlug') ?? pm.get('cityName') ?? '').trim()),
      filter(Boolean),
      distinctUntilChanged(),
      tap((slug) => (this.citySlug = slug))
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
          tap((city) => {
            this.cityTitle = city?.name ?? '';
            this.attractionsLength = city?.attractions?.length ?? 0;
            this.applySeo(city);
          }),
          catchError((err) => {
            console.error('getAttractionsByCitySlug failed', err);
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

    this.city$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  get isListMode(): boolean {
    return this.viewMode === 'list';
  }

  toggleViewMode(): void {
    this.viewMode = this.isListMode ? 'carousel' : 'list';
  }

  isSmallCity(city: City | null): boolean {
    return (city?.attractions?.length ?? 0) <= 5;
  }

  getCoverImage(foto: string | null | undefined): string {
    return foto && this.hasValidImageExtension(foto) ? foto : '/assets/default-cover.jpg';
  }

  getImageSrc(foto: string | null | undefined): string {
    return foto && this.hasValidImageExtension(foto) ? foto : '/assets/traveller-guide-logo.svg';
  }

  imageSrcFn = (foto: string | null) => this.getImageSrc(foto);

  getImageOpacity(foto: string | null | undefined): string {
    return !foto || !this.hasValidImageExtension(foto) ? '0.5' : '1';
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

  trackSlug = (_: number, item: { slug?: string | null; name?: string | null }) =>
    (item?.slug ?? item?.name ?? '').toString();

  onPick(slug: string): void {
    const clean = (slug ?? '').trim();
    if (!clean || !isPlatformBrowser(this.platformId)) return;

    if (!this.isListMode) this.viewMode = 'list';

    this.zone.runOutsideAngular(() => {
      let tries = 0;

      const tryScroll = () => {
        const el = this.document.querySelector(
          `[data-attraction="${clean}"]`
        ) as HTMLElement | null;

        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        tries++;
        if (tries < 12) requestAnimationFrame(tryScroll);
      };

      requestAnimationFrame(() => requestAnimationFrame(tryScroll));
    });
  }

  stripLinksFromHtml(value: string | null | undefined): string {
    const html = value ?? '';
    return html.replace(/<a\b[^>]*>(.*?)<\/a>/gis, '$1');
  }

  onImgError(e: Event, fallback: string): void {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;
    if (img.dataset['fallbackApplied'] === '1') return;

    img.dataset['fallbackApplied'] = '1';
    img.src = fallback;
  }

  onCoverError(e: Event): void {
    this.onImgError(e, '/assets/default-cover.jpg');
  }

  onPlaceError(e: Event): void {
    this.onImgError(e, '/assets/traveller-guide-logo.svg');
  }

  private applySeo(city: City | null): void {
    if (!city?.name) return;

    const cityName = city.name;
    const countryName = city.country?.name?.trim() || '';
    const countryPart = countryName ? `, ${countryName}` : '';
    const count = city.attractions?.length ?? 0;

    const origin = isPlatformBrowser(this.platformId)
      ? this.document.location.origin
      : environment.siteUrl;

    const pageTitle = `Best things to do in ${cityName}${countryPart} (${count} top attractions)`;
    const desc =
      `Discover the best things to do in ${cityName}${countryPart}: ${count} top attractions, must-see places to visit, and local highlights for an easy itinerary.`;

    const canonical = `${origin}/attractions/${this.citySlug}`;

    this.title.setTitle(`${pageTitle} | Traveller Guide`);
    this.meta.updateTag({ name: 'description', content: desc });

    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: desc });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:url', content: canonical });

    const cover = city.foto ? this.getCoverImage(city.foto) : '';
    if (cover) this.meta.updateTag({ property: 'og:image', content: cover });

    this.setCanonicalUrl(canonical);

    this.jsonLd.setJsonLd('page', {
      '@context': 'https://schema.org',
      '@type': 'City',
      name: cityName,
      url: canonical,
      description: city.description || undefined,
      containedInPlace: countryName ? { '@type': 'Country', name: countryName } : undefined,
    });
  }

  private setCanonicalUrl(url: string): void {
    if (!isPlatformBrowser(this.platformId)) return;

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
}
