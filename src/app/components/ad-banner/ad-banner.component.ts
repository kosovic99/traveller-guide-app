import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  AfterViewChecked,
  Component,
  DestroyRef,
  ElementRef,
  Input,
  NgZone,
  PLATFORM_ID,
  ViewChild,
  inject,
  ChangeDetectionStrategy
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CookieConsentService, TgConsent } from '../../services/cookies-and-ads/cookie-consent.service';
import { AdsenseService } from '../../services/cookies-and-ads/adsense.service';
import { TRACKING_CONFIG } from '../../config/tracking.config';

type AdVariant = 'inline' | 'sidebar';

@Component({
  selector: 'app-ad-banner',
  standalone: true,
  host: { class: 'block w-full' },
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (adsenseOn) {
      <div class="rounded-2xl bg-white ring-1 ring-slate-900/5 shadow-sm overflow-hidden">
        <div class="px-3 py-2 flex items-center justify-between">
          <div class="text-[10px] uppercase tracking-wide text-slate-400">Sponsored</div>
          <div class="text-[10px] text-slate-400">Ad</div>
        </div>

        <div #box [class]="boxClass">
          @if (canShowAds) {
            <ins
              #slot
              class="adsbygoogle block w-full"
              style="display:block"
              [attr.data-ad-client]="adClient || defaultAdClient"
              [attr.data-ad-slot]="adSlot || defaultAdSlot"
              [attr.data-ad-format]="format || defaultFormat"
              data-full-width-responsive="true"
            ></ins>
          } @else {
            <div
              class="absolute inset-0 grid place-items-center text-[11px] text-slate-400 pointer-events-none select-none"
            >
              Ads disabled (cookie choice)
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class AdBannerComponent implements AfterViewInit, AfterViewChecked {
  @Input() variant: AdVariant = 'inline';

  @Input() adClient?: string;
  /** IMPORTANT: keep as string */
  @Input() adSlot?: string;

  @Input() format?: 'auto' | 'rectangle' | 'horizontal' | 'fluid' | 'autorelaxed';

  @ViewChild('slot') slot?: ElementRef<HTMLElement>;
  @ViewChild('box') box?: ElementRef<HTMLElement>;

  private readonly zone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly consent = inject(CookieConsentService);
  private readonly ads = inject(AdsenseService);
  private readonly config = inject(TRACKING_CONFIG);

  readonly adsenseOn = this.config.adsense.enabled;
  readonly defaultAdClient = this.config.adsense.publisherId;
  readonly defaultAdSlot = this.config.adsense.defaultSlot;
  readonly defaultFormat = this.config.adsense.defaultFormat;

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  canShowAds = false;
  private rendered = false;
  private ro?: ResizeObserver;

  get boxClass(): string {
    const base = [
      'relative w-full bg-slate-50',
      'overflow-hidden',
      'flex items-center justify-center',
    ];

    if (this.variant === 'sidebar') {
      return [
        ...base,
        'aspect-square',
        'min-h-[300px]',
        'max-h-[calc(100vh-6rem)]',
      ].join(' ');
    }

    return [
      ...base,
      'aspect-square',
      'min-h-[250px]',
      'sm:min-h-[280px]',
      'max-h-[420px]',
    ].join(' ');
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;
    if (!this.adsenseOn) return;

    this.applyConsent(this.consent.getConsent());

    this.consent.consent$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((c) => this.applyConsent(c));

    const boxEl = this.box?.nativeElement;
    if (boxEl && 'ResizeObserver' in window) {
      this.ro = new ResizeObserver(() => this.tryRender());
      this.ro.observe(boxEl);
    }

    setTimeout(() => this.tryRender(), 0);
  }

  ngAfterViewChecked(): void {
    if (!this.isBrowser) return;
    if (!this.adsenseOn) return;

    this.tryRender();
  }

  private tryRender(): void {
    if (!this.isBrowser) return;
    if (!this.adsenseOn) return;
    if (!this.canShowAds) return;
    if (this.rendered) return;

    const ins = this.slot?.nativeElement;
    const box = this.box?.nativeElement;
    if (!ins || !box) return;
    if (!document.body.contains(ins)) return;

    const r = box.getBoundingClientRect();
    if (r.width < 50 || r.height < 50) return;

    if (ins.getAttribute('data-adsbygoogle-status') === 'done') {
      this.rendered = true;
      return;
    }

    this.zone.runOutsideAngular(() => {
      this.ads.pushAd();
      this.rendered = true;
    });
  }

  private applyConsent(c: TgConsent | null): void {
    const allow = !!c?.marketing;

    if (!allow) {
      this.canShowAds = false;
      this.rendered = false;
      return;
    }

    this.canShowAds = true;
    this.rendered = false;

    setTimeout(() => this.tryRender(), 0);
  }

  ngOnDestroy(): void {
    this.ro?.disconnect();
  }
}
