import {
  AfterViewInit,
  Component,
  ElementRef,
  Inject,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';

import { ComponentsService } from '../../services/components.service';
import { Country } from '../../models/domains';

@Component({
  selector: 'app-europe-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './europe-map.component.html',
  styleUrls: ['./europe-map.component.css'],
})
export class EuropeMapComponent implements OnInit, AfterViewInit {
  @ViewChild('mapSvg', { static: true }) mapSvg!: ElementRef<SVGSVGElement>;

  hoveredName = '';
  private hoveredSlug = '';

  private readonly router = inject(Router);
  private readonly service = inject(ComponentsService);

  private svgEnhanced = false;

  // slugs koji postoje u bazi (da možemo disable-ovati klik ako nema)
  private availableSlugs = new Set<string>();

  // map: normalizovano ime iz DB -> slug iz DB
  private dbNameToSlug = new Map<string, string>();

  // ručne alias-e (samo ako ti DB i SVG naziv ne “legnu”)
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
          console.error('getCountriesList failed', err);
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

  // =========================
  // ✅ SVG EVENT DELEGATION
  // =========================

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

    // mali “anti-spam”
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

  // =========================
  // ✅ INTERNAL HELPERS
  // =========================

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

      a.setAttribute('tabindex', '-1');       // ne ulazi u tab order :contentReference[oaicite:1]{index=1}
      a.setAttribute('focusable', 'false');   // “belt & suspenders” za SVG UA :contentReference[oaicite:2]{index=2}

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
    // dok se lista ne učita, nemoj da blokiraš klik
    if (!this.availableSlugs.size) return true;
    return this.availableSlugs.has(slug);
  }

private navigateToCountry(slug: string): void {
  const countrySlug = (slug ?? '').trim();
  if (!countrySlug) return;

  this.router.navigateByUrl(this.buildAppUrl(`cities/${countrySlug}`));
}

  private findCountryAnchor(target: EventTarget | null): SVGElement | null {
    if (!target) return null;
    const el = target as Element;

    const a = el.closest?.('a.tg-country') as SVGElement | null;
    return a;
  }

  private getAnchorTitle(a: Element): string {
    // radi i za xlink:title i title
    const t =
      a.getAttribute('xlink:title') ||
      a.getAttribute('title') ||
      a.getAttribute('data-title') ||
      '';
    return (t || '').trim();
  }

  private resolveSlugFromName(name: string): string {
    const normalized = this.normalizeName(name);

    // 1) direktno iz DB po imenu
    const dbSlug = this.dbNameToSlug.get(normalized);
    if (dbSlug) return dbSlug;

    // 2) ručni aliasi
    const alias = this.manualAliases[normalized];
    if (alias) return alias;

    // 3) fallback slugify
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

  // ✅ koristi DB slug ako postoji, fallback na slugify (isto kao kod tebe)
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
