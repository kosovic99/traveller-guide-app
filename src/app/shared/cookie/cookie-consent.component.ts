import { Component, signal, afterNextRender, ChangeDetectionStrategy } from '@angular/core';
import { CookieConsentService } from '../../services/cookies-and-ads/cookie-consent.service';

@Component({
  selector: 'app-cookie-consent',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './cookie-consent.component.html',
})
export class CookieConsentComponent {
  showBanner = signal(false);
  isOpen = signal(false);

  analytics = signal(false);
  marketing = signal(false);

  constructor(private consent: CookieConsentService) {
    afterNextRender(() => {
      const existing = this.consent.getConsent();

      this.showBanner.set(!existing);

      if (existing) {
        this.analytics.set(!!existing.analytics);
        this.marketing.set(!!existing.marketing);
      }
    });
  }

  openSettings(): void {
    this.isOpen.set(true);
  }

  closeSettings(): void {
    this.isOpen.set(false);
  }

  acceptAll(): void {
    this.consent.acceptAll();
    this.showBanner.set(false);
    this.isOpen.set(false);
  }

  rejectNonEssential(): void {
    this.consent.rejectNonEssential();
    this.showBanner.set(false);
    this.isOpen.set(false);
  }

  savePrefs(): void {
    this.consent.savePrefs(this.analytics(), this.marketing());
    this.showBanner.set(false);
    this.isOpen.set(false);
  }

  onAnalyticsChange(ev: Event): void {
    this.analytics.set(this.checkedFromEvent(ev));
  }

  onMarketingChange(ev: Event): void {
    this.marketing.set(this.checkedFromEvent(ev));
  }

  private checkedFromEvent(ev: Event): boolean {
    return (ev.target as HTMLInputElement | null)?.checked ?? false;
  }
}
