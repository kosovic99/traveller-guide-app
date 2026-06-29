import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TgLinkDirective } from '../../../seo/tg-link.directive';

@Component({
  standalone: true,
  selector: 'app-legal-notice-page',
  imports: [TgLinkDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
<main class="bg-white">
  <div class="mx-auto w-full max-w-[1000px] px-4 py-10 sm:px-6 lg:px-8">
    <header class="mb-8">
      <h1 class="text-2xl font-semibold tracking-tight text-gray-900">Legal Notice</h1>
      <p class="mt-2 text-sm text-gray-600">
        Last updated: <span class="font-medium text-gray-900">15 Jan 2026</span>
      </p>
      <p class="mt-4 text-sm leading-6 text-gray-700">
        This Legal Notice provides the mandatory operator information for Traveller Guide and important legal disclosures.
      </p>
    </header>

    <div class="space-y-4 text-sm leading-6 text-gray-700">
      <p class="font-semibold text-gray-900">Website operator (Imprint)</p>

      <p><span class="font-medium text-gray-900">Business name:</span> Compass Design e.U.</p>
      <p><span class="font-medium text-gray-900">Address:</span> Dionysius-Andrassy-Straße 6/3, 1190 Vienna, Austria</p>
      <p><span class="font-medium text-gray-900">Email:</span> office@traveller-guide.com</p>

      <p><span class="font-medium text-gray-900">VAT ID (UID):</span> ATU82601016</p>
      <p><span class="font-medium text-gray-900">Company register (Firmenbuch):</span> FN 667764g</p>
      <p><span class="font-medium text-gray-900">Register court (Firmenbuchgericht):</span> Handelsgericht Wien</p>

      <p><span class="font-medium text-gray-900">Trade (Gewerbewortlaut):</span> Dienstleistungen in der automatischen Datenverarbeitung und Informationstechnik</p>
      <p><span class="font-medium text-gray-900">GISA number:</span> 38937651</p>

      <p><span class="font-medium text-gray-900">Competent authority under the Austrian E-Commerce Act (ECG):</span> Magistratisches Bezirksamt des XIX. Bezirkes</p>

      <p class="pt-2 font-semibold text-gray-900">Publisher disclosure (Austria)</p>
      <p><span class="font-medium text-gray-900">Media owner / publisher:</span> Compass Design e.U.</p>
      <p><span class="font-medium text-gray-900">Contact:</span> office@traveller-guide.com</p>
      <p><span class="font-medium text-gray-900">Editorial line (basic direction):</span> Traveller Guide publishes editorial travel content (destinations, attractions, practical trip planning) for information and inspiration.</p>

      <p class="pt-2 font-semibold text-gray-900">Destination coverage note</p>
      <p>
        Traveller Guide currently does not cover the following countries:
        <span class="font-medium text-gray-900">Ukraine, Russia, Israel</span> (content omitted due to the current security situation),
        and <span class="font-medium text-gray-900">Azerbaijan, Kosovo, Malta, Monaco, San Marino, Faroe Islands</span>
        (temporarily omitted due to insufficient data; we are working to publish these as soon as reliable information is collected).
      </p>

      <p class="pt-2 font-semibold text-gray-900">Advertising &amp; affiliate disclosure</p>
      <p>
        Traveller Guide may display advertising and/or use affiliate links. Sponsored or affiliate content will be clearly labeled.
        Advertising/marketing technologies are only activated if you consent in
        <a [tgLink]="'/cookie-settings'" class="underline underline-offset-2 decoration-gray-300 hover:decoration-gray-900">Cookie settings</a>.
      </p>

      <p class="pt-2 font-semibold text-gray-900">Liability for content</p>
      <p>
        We make reasonable efforts to keep information accurate and up to date. However, we do not guarantee completeness or correctness.
        Content is provided for general information and does not constitute travel, legal, or safety advice. Always check official sources
        and local guidance before traveling.
      </p>

      <p class="pt-2 font-semibold text-gray-900">External links</p>
      <p>
        This website may contain links to external websites. We have no control over external content and cannot assume liability for it.
        Responsibility lies with the respective operators.
      </p>

      <p class="pt-2 font-semibold text-gray-900">Copyright, images &amp; AI-generated visuals</p>
      <p>
        Unless otherwise stated, texts and original content on this website are protected by copyright.
        We use license-free images (including sources such as Unsplash and Pixabay) and we also use images created with AI for some visuals.
        If you believe any image infringes your rights, please contact us at
        <span class="font-medium text-gray-900">office@traveller-guide.com</span> and include the page URL and details of your claim.
        We will review and, where appropriate, remove or replace the image promptly.
      </p>

      <p class="pt-2">
        See also: <a [tgLink]="'/privacy'" class="underline underline-offset-2 decoration-gray-300 hover:decoration-gray-900">Privacy &amp; Cookies</a>.
      </p>
    </div>
  </div>
</main>
  `,
})
export class LegalNoticePage {}
