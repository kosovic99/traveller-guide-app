import {
  Component,
  DestroyRef,
  NgZone,
  PLATFORM_ID,
  inject,
  OnInit,
  afterNextRender,
  ChangeDetectionStrategy
} from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { HeaderComponent } from './shared/header/header.component';
import { FooterComponent } from './shared/footer/footer.component';
import { CookieConsentComponent } from './shared/cookie/cookie-consent.component';
import { Meta, Title } from '@angular/platform-browser';
import { JsonLdService } from './services/json-ld.service';

import { AdsenseService } from './services/cookies-and-ads/adsense.service';
import { AdsenseLoaderService } from './services/cookies-and-ads/adsense-loader.service';
import { CookieConsentService, TgConsent } from './services/cookies-and-ads/cookie-consent.service';
import { GoogleTagService } from './services/cookies-and-ads/google-tag.service';

import { TRACKING_CONFIG } from './config/tracking.config';
import { environment } from '../environment/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, CookieConsentComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="min-h-screen flex flex-col">
      <app-header></app-header>

      <main class="flex-1">
        <router-outlet></router-outlet>
      </main>

      <app-footer></app-footer>

      <app-cookie-consent></app-cookie-consent>
    </div>
  `,
})
export class AppComponent implements OnInit {
  private readonly titleSrv = inject(Title);
  private readonly meta = inject(Meta);
  private readonly jsonLd = inject(JsonLdService);

  private readonly router = inject(Router);
  private readonly ads = inject(AdsenseService);
  private readonly adsenseLoader = inject(AdsenseLoaderService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly consent = inject(CookieConsentService);
  private readonly gtagSrv = inject(GoogleTagService);

  private readonly tracking = inject(TRACKING_CONFIG);

  private readonly defaultTitle =
    'travel guide, city guide, things to do - Traveller Guide';

  private readonly defaultDescription =
    'Traveller Guide helps you discover top attractions and the best things to do in cities across Europe — curated highlights, must-see sights, and local picks.';

  private currentConsent: TgConsent | null = null;

  private t1: any = null;
  private t2: any = null;

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;

    this.gtagSrv.init();

    this.consent.consent$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((c) => {
        this.currentConsent = c;
        this.gtagSrv.updateConsent(!!c?.analytics, !!c?.marketing);
        this.runAdsIfAllowed();
      });

    afterNextRender(() => {
      this.runAdsIfAllowed();

      this.router.events
        .pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe(() => this.runAdsIfAllowed());
    });
  }

  private runAdsIfAllowed(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (!this.tracking.adsense.enabled) return;
    if (!this.currentConsent?.marketing) return;

    if (this.t1) clearTimeout(this.t1);
    if (this.t2) clearTimeout(this.t2);

    this.zone.runOutsideAngular(() => {
      void this.adsenseLoader.load().then(() => {
        requestAnimationFrame(() => this.ads.pushAllPending());
        this.t1 = setTimeout(() => this.ads.pushAllPending(), 600);
        this.t2 = setTimeout(() => this.ads.pushAllPending(), 1600);
      });
    });
  }

  ngOnInit(): void {
    this.titleSrv.setTitle(this.defaultTitle);
    this.meta.updateTag({ name: 'description', content: this.defaultDescription });
    this.updateAdsenseMetaTag();

    this.jsonLd.setJsonLd('website', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Traveller Guide',
      alternateName: 'Traveller-Guide.com',
      url: environment.siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: environment.siteUrl + '/search?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    });

    this.jsonLd.setJsonLd('org', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Traveller Guide',
      url: environment.siteUrl,
      logo: environment.siteUrl + '/assets/logo.png',
      sameAs: ['https://www.instagram.com/traveller-guide'],
    });
  }

  private updateAdsenseMetaTag(): void {
    const adsense = this.tracking.adsense;
    if (!adsense.enabled || !adsense.addPublisherMetaTag || !adsense.publisherId) return;

    this.meta.updateTag({
      name: 'google-adsense-account',
      content: adsense.publisherId,
    });
  }
}
