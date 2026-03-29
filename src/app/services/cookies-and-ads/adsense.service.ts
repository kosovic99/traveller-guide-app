import { Injectable, inject } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ADS_FLAG } from '../../config/adsense-flag'; // ✅ prilagodi putanju ako ti je drugačija

@Injectable({ providedIn: 'root' })
export class AdsenseService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  //  master flag (adsense on/off)
  private readonly flags = inject(ADS_FLAG);

  /** Push one ad request. Safe even if script is still loading. */
  pushAd(): void {
    if (!this.isBrowser || !this.flags.adsense) return;

    try {
      const w = window as any;
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // ignore
    }
  }

  /**  SPA helper: push only slots that are actually measurable (not 0x0). */
  pushAllPending(): void {
    if (!this.isBrowser || !this.flags.adsense) return;

    const pending = Array.from(
      document.querySelectorAll<HTMLElement>('ins.adsbygoogle:not([data-adsbygoogle-status])')
    );

    if (!pending.length) return;

    const w = window as any;
    w.adsbygoogle = w.adsbygoogle || [];

    for (const ins of pending) {
      // skip if not in DOM
      if (!document.body.contains(ins)) continue;

      const r = ins.getBoundingClientRect();
      //  prevent 0x0 pushes (hidden / not laid out yet)
      if (r.width < 50 || r.height < 50) continue;

      try {
        w.adsbygoogle.push({});
      } catch {
        // leave it pending for later retry
      }
    }
  }

  /** Useful for debugging */
  isLoaded(): boolean {
    if (!this.isBrowser || !this.flags.adsense) return false;
    const w = window as any;
    return !!w.adsbygoogle && typeof w.adsbygoogle.push === 'function';
  }
}
