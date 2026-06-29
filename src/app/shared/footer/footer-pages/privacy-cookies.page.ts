import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TgLinkDirective } from '../../../seo/tg-link.directive';

@Component({
  standalone: true,
  selector: 'app-privacy-cookies-page',
  imports: [TgLinkDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
<main class="bg-white">
  <div class="mx-auto w-full max-w-[1000px] px-4 py-10 sm:px-6 lg:px-8">
    <header class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight text-gray-900">Privacy &amp; Cookies</h1>
      <p class="mt-2 text-sm text-gray-600">
        Last updated: <span class="font-medium text-gray-900">15 Jan 2026</span>
      </p>
      <p class="mt-4 text-sm leading-6 text-gray-700">
        Traveller Guide is an editorial travel website. We do not require user accounts to read our content.
        This notice explains how personal data may be processed when you visit the site and how cookies/similar technologies are used.
      </p>
    </header>

    <div class="space-y-4 text-sm leading-6 text-gray-700">
      <p class="font-semibold text-gray-900">1) Responsible</p>
      <p><span class="font-medium text-gray-900">Controller:</span> Compass Design e.U.</p>
      <p><span class="font-medium text-gray-900">Address:</span> Dionysius-Andrassy-Straße 6/3, 1190 Vienna, Austria</p>
      <p><span class="font-medium text-gray-900">Email:</span> office@traveller-guide.com</p>

      <p class="pt-2 font-semibold text-gray-900">2) What data we process</p>
      <p>
        When you access our website, our hosting/server infrastructure may process technical information such as:
        IP address, date/time of request, accessed pages (URL), referrer, browser/device information (user-agent), language settings,
        and security/diagnostic events (e.g., to prevent abuse).
      </p>
      <p>
        If you contact us by email, we process the information you provide (your email address, message content, and any data you include)
        in order to respond.
      </p>

      <p class="pt-2 font-semibold text-gray-900">3) Purposes &amp; legal bases</p>
      <p>
        We process personal data for:
        (a) website delivery, stability, and security (legitimate interests),
        (b) responding to inquiries (legitimate interests and/or steps prior to a contract, depending on context),
        and (c) optional analytics and advertising technologies only if you consent (where enabled).
      </p>
      <p>
        You can manage or withdraw consent at any time via
        <a [tgLink]="'/cookie-settings'" class="underline underline-offset-2 decoration-gray-300 hover:decoration-gray-900">Cookie settings</a>.
      </p>

      <p class="pt-2 font-semibold text-gray-900">4) Hosting</p>
      <p>
        Hosting provider: World4You Internet Services GmbH, Wolfgang-Pauli-Straße 2, BT3, 4020 Linz, Austria.
      </p>

      <p class="pt-2 font-semibold text-gray-900">5) Cookies &amp; similar technologies</p>
      <p>
        Cookies are small text files stored on your device. Similar technologies can include local storage or comparable identifiers.
        In Austria/EU, optional cookies (e.g., analytics/advertising) generally require consent, while strictly necessary storage can be used
        to provide the service (for example, to remember your cookie choice). You can manage preferences at any time in
        <a [tgLink]="'/cookie-settings'" class="underline underline-offset-2 decoration-gray-300 hover:decoration-gray-900">Cookie settings</a>.
      </p>

      <p class="pt-2 font-semibold text-gray-900">6) Our cookie categories</p>
      <p>
        <span class="font-medium text-gray-900">Strictly necessary (always on):</span>
        We store your consent choice so the website can remember it (for example, the first-party cookie <span class="font-medium">tg_consent</span>).
        This is required for core functionality.
      </p>
      <p>
        <span class="font-medium text-gray-900">Analytics (optional):</span>
        Used to understand traffic and improve the site. We only activate analytics if you opt in.
        If we enable Google Analytics in the future, typical cookies may include <span class="font-medium">_ga</span> and <span class="font-medium">_ga_*</span>
        (durations are defined by the provider; commonly up to 2 years).
      </p>
      <p>
        <span class="font-medium text-gray-900">Advertising / marketing (optional):</span>
        Used to display ads and measure ad performance. We only activate advertising tags if you opt in.
        We plan to use Google AdSense, but it is not active at this time. When enabled, Google and its partners may store/read identifiers
        (cookies or similar technologies) to deliver and measure ads; cookie names and durations are provider-defined.
      </p>

      <p class="pt-2 font-semibold text-gray-900">7) Google AdSense (planned)</p>
      <p>
        We intend to use Google AdSense in the future. Before we activate AdSense for EEA/UK/Switzerland visitors, we will ensure that consent
        collection and signaling meets Google’s requirements (including the use of an appropriate consent solution where required).
        Until AdSense is activated, no AdSense tags should be loaded by our website.
      </p>

      <p class="pt-2 font-semibold text-gray-900">8) Recipients &amp; international transfers</p>
      <p>
        We use service providers to operate the website (hosting). If you enable analytics/advertising in the future, relevant providers
        may receive data required to deliver those services. Depending on the provider, processing may occur outside the EEA.
        Where applicable, recognized transfer mechanisms may be used (e.g., adequacy decisions or standard contractual clauses).
      </p>

      <p class="pt-2 font-semibold text-gray-900">9) Retention</p>
      <p>
        Server logs are retained for security and troubleshooting in line with our hosting provider’s configuration (World4You indicates
        that web server log files are typically stored for around 2 weeks).
      </p>
      <p>
        Cookie consent information is stored until you change it or for a limited period (commonly 6–12 months, depending on configuration).
        Contact emails are kept as long as needed to respond and meet legal obligations.
      </p>

      <p class="pt-2 font-semibold text-gray-900">10) Your rights</p>
      <p>
        Depending on your situation, you may have the right to access, rectification, deletion, restriction, data portability,
        and to object to processing. Where processing is based on consent, you can withdraw consent at any time (with effect for the future).
      </p>
      <p>
        To exercise your rights, contact: <span class="font-medium text-gray-900">office@traveller-guide.com</span>
      </p>

      <p class="pt-2 font-semibold text-gray-900">11) Complaints (Austria)</p>
      <p>
        If you believe your data protection rights have been violated, you can lodge a complaint with the Austrian Data Protection Authority:
        Datenschutzbehörde, Barichgasse 40–42, 1030 Vienna, Austria, email: dsb@dsb.gv.at.
      </p>

      <p class="pt-2 font-semibold text-gray-900">12) Updates</p>
      <p>
        We may update this notice to reflect changes in services or legal requirements. The latest version is always published on this page.
      </p>

      <p class="pt-2">
        For operator and image licensing disclosures, see:
        <a [tgLink]="'/legal-notice'" class="underline underline-offset-2 decoration-gray-300 hover:decoration-gray-900">Legal Notice</a>.
      </p>
    </div>
  </div>
</main>
  `,
})
export class PrivacyCookiesPage {}
