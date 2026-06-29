import { Injectable, inject } from '@angular/core';
import { TRACKING_CONFIG } from '../../config/tracking.config';

@Injectable({ providedIn: 'root' })
export class AdsenseLoaderService {
  private readonly config = inject(TRACKING_CONFIG);
  private loading?: Promise<void>;

  load(): Promise<void> {
    const adsense = this.config.adsense;
    if (!adsense.enabled || !adsense.publisherId) return Promise.resolve();

    if (document.querySelector('script[data-tg-adsense="1"]')) return Promise.resolve();

    if (this.loading) return this.loading;

    this.loading = new Promise<void>((resolve) => {
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsense.publisherId)}`;
      s.setAttribute('data-tg-adsense', '1');
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });

    return this.loading;
  }
}
