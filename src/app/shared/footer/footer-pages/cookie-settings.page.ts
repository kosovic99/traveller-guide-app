import { Component, DestroyRef, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { afterNextRender } from '@angular/core';
import { CookieConsentService } from '../../../services/cookies-and-ads/cookie-consent.service';
import { TgLinkDirective } from '../../../seo/tg-link.directive';

@Component({
  selector: 'app-cookie-settings-page',
  standalone: true,
  imports: [TgLinkDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <main class="bg-white relative">
      <!-- ✅ TOAST -->
      @if (savedToast()) {
        <div class="fixed top-4 right-4 z-[9999]">
          <div
            class="rounded-xl px-4 py-2 text-sm font-semibold
                   bg-emerald-600/90 text-white shadow-lg ring-1 ring-emerald-500/30
                   backdrop-blur"
            role="status"
            aria-live="polite"
          >
            Saved ✓
          </div>
        </div>
      }

      <div class="mx-auto w-full max-w-[1000px] px-4 py-10 sm:px-6 lg:px-8">
        <header class="mb-8">
          <h1 class="text-2xl font-semibold tracking-tight text-gray-900">Cookie settings</h1>
          <p class="mt-2 text-sm text-gray-600">
            Manage your preferences anytime. Changes apply to this device/browser.
          </p>
        </header>

        <section class="space-y-6">
          <div class="rounded-2xl border border-gray-200 p-5">
            <div class="flex items-start justify-between gap-4">
              <div>
                <h2 class="text-base font-semibold text-gray-900">Strictly necessary</h2>
                <p class="mt-1 text-sm leading-6 text-gray-700">
                  Required for core functionality (e.g., remembering your consent choice, basic security).
                  Always on.
                </p>
              </div>
              <span class="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                Always on
              </span>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 p-5">
            <div class="flex items-start justify-between gap-6">
              <div>
                <h2 class="text-base font-semibold text-gray-900">Analytics</h2>
                <p class="mt-1 text-sm leading-6 text-gray-700">
                  Helps us understand traffic and improve content. Only used if you enable it.
                </p>
              </div>

              <label class="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-gray-300"
                  [checked]="analytics()"
                  (change)="onAnalyticsChange($event)"
                  aria-label="Allow analytics cookies"
                />
                <span class="text-sm font-medium text-gray-900">Allow</span>
              </label>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 p-5">
            <div class="flex items-start justify-between gap-6">
              <div>
                <h2 class="text-base font-semibold text-gray-900">Advertising / marketing</h2>
                <p class="mt-1 text-sm leading-6 text-gray-700">
                  Enables ads and ad performance measurement. Only used if you enable it.
                </p>
              </div>

              <label class="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-gray-300"
                  [checked]="marketing()"
                  (change)="onMarketingChange($event)"
                  aria-label="Allow advertising/marketing cookies"
                />
                <span class="text-sm font-medium text-gray-900">Allow</span>
              </label>
            </div>

            <div class="mt-4 rounded-xl bg-gray-50 p-4">
              <p class="text-sm font-semibold text-gray-900">Important</p>
              <p class="mt-1 text-sm leading-6 text-gray-700">
                If you disable marketing, we won’t load advertising tags. Existing third-party cookies (if any)
                can’t always be removed from here, but no new ad cookies should be created because scripts won’t run.
                You can also delete cookies in your browser settings.
              </p>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 p-5">
            <h2 class="text-base font-semibold text-gray-900">Actions</h2>

            <div class="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                (click)="rejectNonEssential()"
                class="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 transition"
              >
                Reject non-essential
              </button>

              <button
                type="button"
                (click)="save()"
                class="rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition"
              >
                Save preferences
              </button>

              <button
                type="button"
                (click)="acceptAll()"
                class="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
              >
                Accept all
              </button>
            </div>

            <p class="mt-3 text-xs text-gray-500">
              Read more in our
              <a [tgLink]="'/privacy'" class="underline underline-offset-2 hover:text-gray-900">Privacy &amp; Cookies</a>
              and
              <a [tgLink]="'/legal-notice'" class="underline underline-offset-2 hover:text-gray-900">Legal Notice</a>.
            </p>
          </div>
        </section>
      </div>
    </main>
  `,
})
export class CookieSettingsPageComponent {
  analytics = signal(false);
  marketing = signal(false);

  savedToast = signal(false);
  private toastTimer?: number;
  private readonly destroyRef = inject(DestroyRef);

  constructor(private consent: CookieConsentService) {
    afterNextRender(() => {
      const existing = this.consent.getConsent();
      if (existing) {
        this.analytics.set(existing.analytics);
        this.marketing.set(existing.marketing);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
    });
  }

  private showSavedToast(): void {
    this.savedToast.set(true);

    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.savedToast.set(false), 2000);
  }

  onAnalyticsChange(ev: Event): void {
    this.analytics.set(this.checkedFromEvent(ev));
  }

  onMarketingChange(ev: Event): void {
    this.marketing.set(this.checkedFromEvent(ev));
  }

  rejectNonEssential(): void {
    this.analytics.set(false);
    this.marketing.set(false);
    this.consent.rejectNonEssential();
    this.showSavedToast();
  }

  acceptAll(): void {
    this.analytics.set(true);
    this.marketing.set(true);
    this.consent.acceptAll();
    this.showSavedToast();
  }

  save(): void {
    this.consent.savePrefs(this.analytics(), this.marketing());
    this.showSavedToast();
  }

  private checkedFromEvent(ev: Event): boolean {
    return (ev.target as HTMLInputElement | null)?.checked ?? false;
  }
}
