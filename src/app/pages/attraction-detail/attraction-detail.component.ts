import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT, CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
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

@Component({
  selector: 'app-attraction-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, AdBannerComponent],
  templateUrl: './attraction-detail.component.html',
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

    const cityName = city.name;
    const countryName = city.country?.name?.trim() || '';
    const countryPart = countryName ? `, ${countryName}` : '';
    const aName = (this.selectedAttraction.name || '').trim();

    const origin = isPlatformBrowser(this.platformId)
      ? this.document.location.origin
      : environment.siteUrl;

    const canonical = `${origin}/attractions/${this.citySlug}/${this.attractionSlug}`;
    const pageTitle = `${aName} in ${cityName}${countryPart}`;
    const desc =
      `Discover ${aName} in ${cityName}${countryPart}. Find highlights, practical information, and more places to visit nearby.`;

    this.title.setTitle(`${pageTitle} | Traveller Guide`);
    this.meta.updateTag({ name: 'description', content: desc });

    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: desc });
    this.meta.updateTag({ property: 'og:type', content: 'article' });
    this.meta.updateTag({ property: 'og:url', content: canonical });

    const img = this.selectedAttraction?.foto
      ? this.getCoverImage(this.selectedAttraction.foto)
      : this.getCoverImage(city.foto);

    if (img) {
      this.meta.updateTag({ property: 'og:image', content: img });
    }

    this.setCanonicalUrl(canonical);

    this.jsonLd.setJsonLd('page', {
      '@context': 'https://schema.org',
      '@type': 'TouristAttraction',
      name: aName,
      url: canonical,
      image: img ? [img] : undefined,
      description: this.stripHtml(this.selectedAttraction?.description),
      isPartOf: {
        '@type': 'City',
        name: cityName,
        url: `${origin}/attractions/${this.citySlug}`,
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: cityName,
        addressCountry: countryName || undefined,
      },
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
