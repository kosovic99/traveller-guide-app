import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { TgLinkDirective } from '../../seo/tg-link.directive';

export type CardVariant = 'default' | 'mini' | 'miniSquare';

export type CardTone =
  | 'slate'
  | 'orange'
  | 'blue'
  | 'violet'
  | 'emerald'
  | 'teal'
  | 'amber'
  | 'rose'
  | 'green'
  | 'red'
  | 'indigo';

export type CardTag = { label: string; tone?: CardTone };

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule, TgLinkDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './card.component.html',
})
export class CardComponent implements OnChanges {
  @Input() routerLink: any[] | string | null = null;
  @Input() queryParams?: Record<string, string | number | boolean | null | undefined>;
  @Input({ required: true }) title!: string;
  @Input() subtitle?: string | null;

  @Input() imageSrc?: string | null;
  @Input() imageAlt?: string | null;

  @Input() badge?: string | null;
  @Input() icon?: string | null;

  @Input() flag?: string | null;
  @Input() metaRight?: string | null;

  @Input() tone: CardTone = 'slate';
  @Input() variant: CardVariant = 'default';

  @Input() kicker?: string | null;
  @Input() tags?: CardTag[] | null;

  @Input() linkTitle?: string | null;
  @Input() ariaLabel?: string | null;
  @Input() imgTitle?: string | null;

  imgOk = true;

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['imageSrc']) this.imgOk = true;
  }

  get cardLink(): string | null {
    return this.normalizeRouterLinkInput(this.routerLink);
  }

  private normalizeRouterLinkInput(value: any[] | string | null): string | null {
    if (value === null || value === undefined) return null;

    if (typeof value === 'string') {
      const s = value.trim();
      return s || null;
    }

    if (!Array.isArray(value)) return null;

    const parts = value
      .filter((x) => x !== null && x !== undefined)
      .filter((x) => typeof x === 'string' || typeof x === 'number' || typeof x === 'boolean')
      .map((x) => String(x).trim())
      .filter(Boolean)
      .map((x) => x.replace(/^\/+|\/+$/g, ''))
      .filter(Boolean);

    return parts.length ? `/${parts.join('/')}` : '/';
  }

  onImgError(): void {
    this.imgOk = false;
  }

  isIconUrl(v?: string | null): boolean {
    const s = (v ?? '').trim();
    if (!s) return false;
    return (
      s.startsWith('http') ||
      s.startsWith('/assets') ||
      s.endsWith('.svg') ||
      s.endsWith('.png') ||
      s.endsWith('.jpg') ||
      s.endsWith('.jpeg') ||
      s.endsWith('.webp')
    );
  }

  resolvedKicker(): string | null {
    const v = (this.kicker ?? '').trim();
    return v || null;
  }

  tagTone(t?: CardTone): CardTone {
    return t ?? this.tone;
  }

  pillClass(tone: CardTone): string {
    const map: Record<CardTone, string> = {
      slate: 'ring-slate-200/80 bg-slate-50 text-slate-700 hover:bg-slate-100',
      orange: 'ring-orange-200/80 bg-orange-50 text-orange-800 hover:bg-orange-100',
      blue: 'ring-blue-200/80 bg-blue-50 text-blue-800 hover:bg-blue-100',
      violet: 'ring-violet-200/80 bg-violet-50 text-violet-800 hover:bg-violet-100',
      emerald: 'ring-emerald-200/80 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
      teal: 'ring-teal-200/80 bg-teal-50 text-teal-800 hover:bg-teal-100',
      amber: 'ring-amber-200/80 bg-amber-50 text-amber-900 hover:bg-amber-100',
      rose: 'ring-rose-200/80 bg-rose-50 text-rose-800 hover:bg-rose-100',
      green: 'ring-green-200/80 bg-green-50 text-green-800 hover:bg-green-100',
      red: 'ring-red-300 bg-red-100 text-red-900 hover:bg-red-200',
      indigo: 'ring-indigo-200/80 bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
    };
    return `transition ${map[tone]}`;
  }

  toneBar(): string {
    const map: Record<CardTone, string> = {
      slate: 'from-slate-600 to-slate-200',
      orange: 'from-orange-600 to-orange-200',
      blue: 'from-blue-600 to-blue-200',
      violet: 'from-violet-600 to-violet-200',
      emerald: 'from-emerald-600 to-emerald-200',
      teal: 'from-teal-600 to-teal-200',
      amber: 'from-amber-600 to-amber-200',
      rose: 'from-rose-600 to-rose-200',
      green: 'from-green-600 to-green-200',
      red: 'from-red-700 to-red-200',
      indigo: 'from-indigo-700 to-indigo-200',
    };
    return map[this.tone];
  }

  private extractNumber(text?: string | null): number | null {
    const s = (text ?? '').trim();
    if (!s) return null;

    const m = s.match(/(\d[\d.,]*)/);
    if (!m) return null;

    const normalized = m[1].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.');
    const n = Number.parseFloat(normalized);
    return Number.isFinite(n) ? Math.round(n) : null;
  }

  private inferredCount(): number | null {
    return this.extractNumber(this.metaRight) ?? this.extractNumber(this.subtitle) ?? null;
  }

  get resolvedLinkTitle(): string {
    const explicit = (this.linkTitle ?? '').trim();
    if (explicit) return explicit;

    const name = (this.title ?? '').trim();
    if (!name) return '';

    const count = this.inferredCount();
    const badge = (this.badge ?? '').toLowerCase();

    if (badge === 'country') {
      return count
        ? `${name} — Explore ${count} most visited cities in ${name}`
        : `${name} — Explore the most visited cities in ${name}`;
    }

    if (badge === 'city') {
      return count
        ? `${name} — Discover ${count} top things to do & attractions in ${name}`
        : `${name} — Top things to do & attractions in ${name}`;
    }

    return name;
  }

  get resolvedAriaLabel(): string {
    const explicit = (this.ariaLabel ?? '').trim();
    return explicit || this.resolvedLinkTitle || (this.title ?? '');
  }

  get resolvedAlt(): string {
    return (this.imageAlt ?? '').trim() || (this.title ?? '').trim();
  }

  get resolvedImgTitle(): string {
    const explicit = (this.imgTitle ?? '').trim();
    return explicit || this.resolvedLinkTitle;
  }
}
