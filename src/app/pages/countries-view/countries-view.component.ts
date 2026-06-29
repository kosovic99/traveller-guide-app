import { Component, computed, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { catchError, finalize, of } from 'rxjs';
import { NgxSpinnerComponent, NgxSpinnerService } from 'ngx-spinner';
import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';

import { ComponentsService } from '../../services/components.service';
import { Country } from '../../models/domains';
import { CardComponent } from '../../components/card/card.component';
import { AdBannerComponent } from '../../components/ad-banner/ad-banner.component';
import { environment } from '../../../environment/environment';
import { TgLinkDirective } from '../../seo/tg-link.directive';
import { logApiError } from '../../api/api-error';

@Component({
  selector: 'app-countries-view',
  standalone: true,
  templateUrl: './countries-view.component.html',
  styleUrls: ['./countries-view.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ NgxSpinnerComponent, CardComponent, AdBannerComponent, TgLinkDirective],
})
export class CountriesViewComponent implements OnInit {
  readonly countries = computed(() => {
    const query = this.searchedText().trim().toLowerCase();
    const countries = this.allCountries();
    if (!query) return countries;

    return countries.filter((country) => country.name?.toLowerCase().includes(query));
  });
  readonly allCountries = signal<Country[]>([]);
  readonly searchedText = signal('');
  readonly loading = signal(true);

  private readonly spinner = inject(NgxSpinnerService);
  private readonly service = inject(ComponentsService);

  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  ngOnInit(): void {
    this.spinner.show();
    this.loading.set(true);

    this.service.getCountriesList().pipe(
      catchError((err) => {
        logApiError('countries.list', err);
        return of([] as Country[]);
      }),
      finalize(() => {
        this.loading.set(false);
        this.spinner.hide();
      })
    ).subscribe((res) => {
      this.allCountries.set(res);
      this.service.behaviorCountries$.next(res);

      this.applySeo(res?.length ?? 0);
    });
  }

  private applySeo(total: number): void {
    const pageTitle = `Countries in Europe (${total})`;
    this.title.setTitle(`${pageTitle} | Traveller Guide`);

    const desc =
      `Browse ${total} countries and discover top cities and attractions across Europe. Plan your next trip with Traveller Guide.`;
    this.meta.updateTag({ name: 'description', content: desc });

    // OG
    this.meta.updateTag({ property: 'og:title', content: pageTitle });
    this.meta.updateTag({ property: 'og:description', content: desc });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:image', content: environment.siteUrl + '/assets/logo.png' });

    // Canonical
    const canonical = this.buildSeoUrl('/countries');
    this.setCanonicalUrl(canonical);
    this.meta.updateTag({ property: 'og:url', content: canonical });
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

  onSearchTextEntered(value: string): void {
    this.searchedText.set(value.toLowerCase());
  }

  countryRouteSlug(c: Country): string {
    return (c.slug && String(c.slug).trim()) ? String(c.slug).trim() : this.toCountrySlug(c.name);
  }

  countrySubtitle(c: Country): string {
    const cities = c.cityCount ?? c.city_count ?? 0;
    const attrs = c.attractionCount ?? c.attraction_count ?? 0;
    return `${cities} cities · ${attrs} attractions`;
  }

  toCountrySlug(name: string | null | undefined): string {
    return (name || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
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
