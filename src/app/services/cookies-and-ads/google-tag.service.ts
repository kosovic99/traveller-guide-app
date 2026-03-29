import { Injectable, inject } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class GoogleTagService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  updateConsent(analytics: boolean, marketing: boolean) {
    if (!this.isBrowser) return;

    const gtag = (window as any).gtag as undefined | ((...a: any[]) => void);
    if (!gtag) return;

    gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied',
    });
  }
}
