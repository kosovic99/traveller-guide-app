import { Injectable, inject } from '@angular/core';
import { ADS_FLAG } from '../../config/adsense-flag';

@Injectable({ providedIn: 'root' })
export class AdsenseLoaderService {
  private readonly flags = inject(ADS_FLAG);
  private loading?: Promise<void>;

  load(client: string): Promise<void> {
    if (!this.flags.adsense) return Promise.resolve();

    // već ubačeno?
    if (document.querySelector('script[data-tg-adsense="1"]')) return Promise.resolve();

    if (this.loading) return this.loading;

    this.loading = new Promise<void>((resolve) => {
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
      s.setAttribute('data-tg-adsense', '1');
      s.onload = () => resolve();
      s.onerror = () => resolve(); // fail-safe
      document.head.appendChild(s);
    });

    return this.loading;
  }
}
