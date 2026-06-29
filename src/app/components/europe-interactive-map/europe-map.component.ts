import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  inject,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { catchError, of } from 'rxjs';
import { logApiError } from '../../api/api-error';

import { ComponentsService } from '../../services/components.service';
import { Country } from '../../models/domains';
import { buildAppPath } from '../../seo/seo-path';

@Component({
  selector: 'app-europe-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './europe-map.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./europe-map.component.css'],
})
export class EuropeMapComponent implements OnInit, AfterViewInit {
  @ViewChild('mapSvg', { static: true }) mapSvg!: ElementRef<SVGSVGElement>;

  hoveredName = '';
  private hoveredSlug = '';

  private readonly service = inject(ComponentsService);
  private readonly document = inject(DOCUMENT);

  private svgEnhanced = false;

  private availableSlugs = new Set<string>();
  private dbNameToSlug = new Map<string, string>();

  private readonly manualAliases: Record<string, string> = {
    'czech republic': 'czechia',
    'republic of ireland': 'ireland',
    'russian federation': 'russia',
    'north macedonia': 'north-macedonia',
    'bosnia & herzegovina': 'bosnia-and-herzegovina',
    'bosnia and herzegovina': 'bosnia-and-herzegovina',
    'vatican': 'vatican-city',
    'uk': 'united-kingdom',
  };

  private activeAnchor: SVGElement | null = null;

  constructor(@Inject(PLATFORM_ID) private platformId: object) {}

  ngOnInit(): void {
    const cached = this.service.behaviorCountries$.value;

    if (cached?.length) {
      this.ingestCountries(cached);
      this.applyAvailabilityToSvg();
      return;
    }

    this.service
      .getCountriesList()
      .pipe(
        catchError((err) => {
          logApiError('europe-map.countries', err);
          return of([] as Country[]);
        })
      )
      .subscribe((list) => {
        this.service.behaviorCountries$.next(list);
        this.ingestCountries(list);
        this.applyAvailabilityToSvg();
      });
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.enhanceSvgAnchors();
    this.svgEnhanced = true;
    this.applyAvailabilityToSvg();
  }

  onSvgClick(ev: MouseEvent): void {
    const a = this.findCountryAnchor(ev.target);
    if (!a) return;

    ev.preventDefault();

    const slug = (a as any).dataset?.slug as string | undefined;
    if (!slug) return;
    if (!this.isAvailable(slug)) return;

    this.clearHover();
    this.clearActive();
    this.navigateToCountry(slug);
  }

  onSvgKeydown(ev: KeyboardEvent): void {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;

    const a = this.findCountryAnchor(ev.target);
    if (!a) return;

    ev.preventDefault();

    const slug = (a as any).dataset?.slug as string | undefined;
    if (!slug) return;
    if (!this.isAvailable(slug)) return;

    this.navigateToCountry(slug);
  }

  onSvgPointerMove(ev: PointerEvent): void {
    const a = this.findCountryAnchor(ev.target);
    if (!a) {
      this.clearHover();
      return;
    }

    const name = ((a as any).dataset?.name as string | undefined) ?? '';
    const slug = ((a as any).dataset?.slug as string | undefined) ?? '';

    if (slug === this.hoveredSlug) return;

    this.hoveredSlug = slug;
    this.hoveredName = name;

    this.setActive(a);
  }

  onSvgPointerLeave(): void {
    this.clearHover();
    this.clearActive();
  }

  onSvgFocusIn(ev: FocusEvent): void {
    const a = this.findCountryAnchor(ev.target);
    if (!a) return;

    const name = ((a as any).dataset?.name as string | undefined) ?? '';
    const slug = ((a as any).dataset?.slug as string | undefined) ?? '';

    this.hoveredSlug = slug;
    this.hoveredName = name;

    this.setActive(a);
  }

  onSvgFocusOut(): void {
    this.clearHover();
    this.clearActive();
  }

  private ingestCountries(list: Country[]): void {
    this.availableSlugs = new Set(
      (list ?? [])
        .map((c) => this.countryRouteSlug(c))
        .filter((x) => !!x)
    );

    this.dbNameToSlug.clear();
    for (const c of list ?? []) {
      const key = this.normalizeName(c.name ?? '');
      const slug = this.countryRouteSlug(c);
      if (key && slug) this.dbNameToSlug.set(key, slug);
    }
  }

  private enhanceSvgAnchors(): void {
    const svg = this.mapSvg?.nativeElement;
    if (!svg) return;

    const anchors = Array.from(svg.querySelectorAll('a'));
    for (const a of anchors) {
      const name = this.getAnchorTitle(a);
      if (!name) continue;

      const slug = this.resolveSlugFromName(name);

      (a as any).dataset.slug = slug;
      (a as any).dataset.name = name;

      a.setAttribute('tabindex', '-1');
      a.setAttribute('focusable', 'false');

      a.classList.add('tg-country');
    }
  }

  private applyAvailabilityToSvg(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (!this.svgEnhanced) return;

    const svg = this.mapSvg?.nativeElement;
    if (!svg) return;

    const anchors = Array.from(svg.querySelectorAll('a.tg-country'));
    for (const a of anchors) {
      const slug = (a as any).dataset?.slug as string | undefined;
      if (!slug) continue;

      const ok = this.isAvailable(slug);
      a.setAttribute('data-available', ok ? '1' : '0');
    }
  }

  private isAvailable(slug: string): boolean {
    if (!this.availableSlugs.size) return true;
    return this.availableSlugs.has(slug);
  }

  private navigateToCountry(slug: string): void {
    const countrySlug = (slug ?? '').trim();
    if (!countrySlug) return;

    this.goToUrl(buildAppPath(`cities/${countrySlug}`));
  }

  private goToUrl(url: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.document.location.assign(url);
  }

  private findCountryAnchor(target: EventTarget | null): SVGElement | null {
    if (!target) return null;
    const el = target as Element;
    return el.closest?.('a.tg-country') as SVGElement | null;
  }

  private getAnchorTitle(a: Element): string {
    const t =
      a.getAttribute('xlink:title') ||
      a.getAttribute('title') ||
      a.getAttribute('data-title') ||
      '';
    return (t || '').trim();
  }

  private resolveSlugFromName(name: string): string {
    const normalized = this.normalizeName(name);

    const dbSlug = this.dbNameToSlug.get(normalized);
    if (dbSlug) return dbSlug;

    const alias = this.manualAliases[normalized];
    if (alias) return alias;

    return this.slugify(name);
  }

  private normalizeName(value: string): string {
    return (value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  private slugify(value: string): string {
    return (value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private countryRouteSlug(c: Country): string {
    const s = (c as any)?.slug;
    if (s && String(s).trim()) return String(s).trim();
    return this.slugify(c?.name ?? '');
  }

  private setActive(a: SVGElement): void {
    if (this.activeAnchor === a) return;

    if (this.activeAnchor) this.activeAnchor.setAttribute('data-active', '0');
    this.activeAnchor = a;
    this.activeAnchor.setAttribute('data-active', '1');
  }

  private clearActive(): void {
    if (!this.activeAnchor) return;
    this.activeAnchor.setAttribute('data-active', '0');
    this.activeAnchor = null;
  }

  private clearHover(): void {
    this.hoveredSlug = '';
    this.hoveredName = '';
  }

  private buildAppUrl(
    path: string,
    queryParams?: Record<string, string | number | boolean | null | undefined>
  ): string {
    const cleanPath = (path || '')
      .split('?')[0]
      .split('#')[0]
      .replace(/^\/+|\/+$/g, '');

    const finalPath = cleanPath ? `/${cleanPath}/` : '/';

    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(queryParams ?? {})) {
      if (value === undefined || value === null) continue;

      const str = String(value).trim();
      if (!str) continue;

      params.set(key, str);
    }

    const qs = params.toString();
    return qs ? `${finalPath}?${qs}` : finalPath;
  }
}
