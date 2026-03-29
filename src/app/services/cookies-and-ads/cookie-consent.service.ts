import { Injectable, inject } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject } from 'rxjs';

export type TgConsent = {
  v: 1;
  updatedAt: string; // ISO date
  analytics: boolean;
  marketing: boolean;
};

const CONSENT_COOKIE = 'tg_consent';
const CONSENT_DAYS = 365;
const SAME_SITE: 'Lax' | 'Strict' | 'None' = 'Lax';

@Injectable({ providedIn: 'root' })
export class CookieConsentService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly consent$ = new BehaviorSubject<TgConsent | null>(null);

  constructor() {
    if (this.isBrowser) {
      this.consent$.next(this.getConsent());
    }
  }

  getConsent(): TgConsent | null {
    if (!this.isBrowser) return null;

    const raw = this.getCookie(CONSENT_COOKIE);
    if (!raw) return null;

    try {
      const parsed = JSON.parse(decodeURIComponent(raw));
      return {
        v: 1,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        analytics: !!parsed.analytics,
        marketing: !!parsed.marketing,
      };
    } catch {
      return null;
    }
  }

  acceptAll(): void {
    this.savePrefs(true, true);
  }

  rejectNonEssential(): void {
    this.savePrefs(false, false);
  }

  savePrefs(analytics: boolean, marketing: boolean): void {
    if (!this.isBrowser) return;

    const consent: TgConsent = {
      v: 1,
      updatedAt: new Date().toISOString(),
      analytics,
      marketing,
    };

    this.deleteCookieVariants(CONSENT_COOKIE);
    this.setCookieRoot(
      CONSENT_COOKIE,
      encodeURIComponent(JSON.stringify(consent)),
      CONSENT_DAYS
    );

    if (!analytics) {
      this.deleteMatchingCookies([
        /^_ga($|_)/,
        /^_gid$/,
        /^_gat/,
        /^FPLC$/,
        /^FPID$/,
        /^FPAU$/,
      ]);
    }

    if (!marketing) {
      this.deleteMatchingCookies([
        /^_gcl_/,
        /^__gads$/,
        /^__gpi$/,
        /^__eoi$/,
      ]);
    }

    this.consent$.next(consent);
  }

  // -------------------------
  // Cookie helpers
  // -------------------------

  private getCookie(name: string): string | null {
    if (!this.isBrowser) return null;

    const all = document.cookie ? document.cookie.split('; ') : [];
    for (const item of all) {
      const eq = item.indexOf('=');
      const k = eq >= 0 ? item.slice(0, eq) : item;
      if (k === name) {
        return eq >= 0 ? item.slice(eq + 1) : '';
      }
    }
    return null;
  }

  private setCookieRoot(name: string, value: string, days: number): void {
    if (!this.isBrowser) return;

    const maxAge = Math.max(0, Math.floor(days * 24 * 60 * 60));
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie =
      `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=${SAME_SITE}${secure}`;
  }

  private deleteCookieVariants(name: string): void {
    if (!this.isBrowser) return;

    const secure = location.protocol === 'https:' ? '; Secure' : '';
    const host = location.hostname;

    const pathsToTry = new Set<string>(['/', location.pathname]);
    const parts = location.pathname.split('/').filter(Boolean);
    let p = '';
    for (const part of parts) {
      p += '/' + part;
      pathsToTry.add(p);
    }

    for (const path of pathsToTry) {
      document.cookie = `${name}=; Path=${path}; Max-Age=0; SameSite=${SAME_SITE}${secure}`;
    }

    if (host.includes('.')) {
      const domainVariants = [`; Domain=${host}`, `; Domain=.${host}`];
      for (const d of domainVariants) {
        for (const path of pathsToTry) {
          document.cookie = `${name}=; Path=${path}; Max-Age=0; SameSite=${SAME_SITE}${d}${secure}`;
        }
      }
    }
  }

  private deleteMatchingCookies(patterns: RegExp[]): void {
    if (!this.isBrowser) return;

    const names = (document.cookie ? document.cookie.split('; ') : [])
      .map(x => x.split('=')[0])
      .filter(Boolean);

    for (const n of names) {
      if (patterns.some(re => re.test(n))) {
        this.deleteCookieVariants(n);
      }
    }
  }
}
