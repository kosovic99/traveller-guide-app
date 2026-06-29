import { Injectable, inject } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TRACKING_CONFIG } from '../../config/tracking.config';

@Injectable({ providedIn: 'root' })
export class GoogleTagService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly config = inject(TRACKING_CONFIG);
  private initialized = false;

  init(): void {
    if (!this.isBrowser) return;
    if (this.initialized) return;
    if (!this.config.googleTag.enabled || !this.config.googleTag.id) return;

    this.initialized = true;

    const w = window as any;
    w.dataLayer = w.dataLayer || [];
    w.gtag = w.gtag || function gtag() {
      w.dataLayer.push(arguments);
    };

    const consent = this.config.googleTag.consentMode;
    if (consent.enabled) {
      w.gtag('consent', 'default', {
        ad_storage: consent.defaultConsent.adStorage,
        ad_user_data: consent.defaultConsent.adUserData,
        ad_personalization: consent.defaultConsent.adPersonalization,
        analytics_storage: consent.defaultConsent.analyticsStorage,
        wait_for_update: consent.waitForUpdateMs,
      });
      w.gtag('set', 'ads_data_redaction', consent.adsDataRedaction);
      w.gtag('set', 'url_passthrough', consent.urlPassthrough);
    }

    this.appendScript(this.config.googleTag.id);
    w.gtag('js', new Date());
    w.gtag('config', this.config.googleTag.id);
  }

  updateConsent(analytics: boolean, marketing: boolean) {
    if (!this.isBrowser) return;
    if (!this.config.googleTag.enabled) return;

    const gtag = (window as any).gtag as undefined | ((...a: any[]) => void);
    if (!gtag) return;

    gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied',
    });
  }

  private appendScript(id: string): void {
    if (document.querySelector('script[data-tg-google-tag="1"]')) return;

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    script.setAttribute('data-tg-google-tag', '1');
    document.head.appendChild(script);
  }
}
