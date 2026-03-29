import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CardComponent, CardTone } from '../card/card.component';
import { CategorySeedStoreService } from '../../services/category-seed-store.service';
import { City } from '../../models/domains';

export type ExploreTone =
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

export type ExploreItemKind = 'city' | 'attraction';

export type ExploreItemRef = {
  id: number;
  kind: ExploreItemKind;
  title: string;
  subtitle?: string;

  slug: string;
  countrySlug?: string;

  countryFlag?: string | null;
  attractionCount?: number | null;

  imageSrc?: string | null;
};

export type ExploreBlock = {
  key: string;   // category slug
  title: string; // category name
  subtitle?: string;
  pillLabel?: string;
  tone: ExploreTone;
};

type BlockState = {
  loading: boolean;
  items: ExploreItemRef[];
};

@Component({
  selector: 'app-explore-by-category',
  standalone: true,
  imports: [CommonModule, CardComponent],
  templateUrl: './explore-by-category.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExploreByCategoryComponent implements OnChanges {
  @Input({ required: true }) blocks: ExploreBlock[] = [];
  @Input() pageSize = 24; // ✅ 24 random

  @Output() itemSelected = new EventEmitter<ExploreItemRef>();
  @Output() categoryMore = new EventEmitter<string>();

  activeKey = '';

  private readonly seed = inject(CategorySeedStoreService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  private readonly state = new Map<string, BlockState>();

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['blocks']) {
      if (!this.activeKey && this.blocks?.length) this.activeKey = this.blocks[0].key;
      if (this.activeKey && !this.blocks.some(b => b.key === this.activeKey) && this.blocks?.length) {
        this.activeKey = this.blocks[0].key;
      }
      this.ensureLoaded(this.activeKey);
    }
  }

  get activeBlock(): ExploreBlock | null {
    return this.blocks.find(b => b.key === this.activeKey) ?? null;
  }

  selectKey(key: string): void {
    if (this.activeKey === key) return;
    this.activeKey = key;
    this.ensureLoaded(key);
    this.cdr.markForCheck();
  }

  pickItem(it: ExploreItemRef): void {
    this.itemSelected.emit(it);
  }

  moreCitiesForCategory(): void {
    if (!this.activeKey) return;
    this.categoryMore.emit(this.activeKey);
  }

  get loading(): boolean {
    return this.getState(this.activeKey).loading;
  }

  get pageItems(): ExploreItemRef[] {
    return this.getState(this.activeKey).items;
  }

  // ---------------- private ----------------

  private getState(key: string): BlockState {
    if (!this.state.has(key)) {
      this.state.set(key, { loading: false, items: [] });
    }
    return this.state.get(key)!;
  }

  private ensureLoaded(categorySlug: string): void {
    const key = (categorySlug || '').trim();
    if (!key) return;

    const s = this.getState(key);
    if (s.items.length) return; // već popunjeno

    s.loading = true;
    this.cdr.markForCheck();

    // ✅ seed je već učitan u Home-u; ali ako user dođe direktno, ovo je i dalje safe
    this.seed.loadCategorySeed(this.pageSize)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        // osiguraj random top 24 iz memorije
        this.seed.ensureTopCities(key, this.pageSize, 120);

        this.seed.topCities$(key)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((cities) => {
            s.items = (cities ?? []).map(c => this.cityToItem(c));
            s.loading = false;
            this.cdr.markForCheck();
          });
      });
  }

  private cityToItem(c: City): ExploreItemRef {
    return {
      id: c.id,
      kind: 'city',
      title: c.name,
      subtitle: c.country?.name ?? '',
      slug: c.slug,
      countrySlug: c.country?.slug ?? undefined,
      countryFlag: c.country?.flag ?? null,
      attractionCount: c.attraction_count ?? null,
      imageSrc: c.foto ?? null,
    };
  }

  pillClass(tone: ExploreTone, active: boolean): string {
    const base = 'rounded-full px-3 py-1 text-[11px] sm:text-xs font-semibold ring-1 transition whitespace-nowrap';
    const activeBoost = active ? ' shadow-sm ring-2' : ' hover:brightness-[0.98]';

    const map: Record<ExploreTone, string> = {
      slate: 'ring-slate-200/80 bg-slate-50 text-slate-700 hover:bg-slate-100',
      orange: 'ring-orange-200/80 bg-orange-50 text-orange-800 hover:bg-orange-100',
      blue: 'ring-sky-200/80 bg-sky-50 text-sky-800 hover:bg-sky-100',
      violet: 'ring-violet-200/80 bg-violet-50 text-violet-800 hover:bg-violet-100',
      emerald: 'ring-emerald-200/80 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
      teal: 'ring-teal-200/80 bg-teal-50 text-teal-800 hover:bg-teal-100',
      amber: 'ring-amber-200/80 bg-amber-50 text-amber-900 hover:bg-amber-100',
      rose: 'ring-rose-200/80 bg-rose-50 text-rose-800 hover:bg-rose-100',
      green: 'ring-green-200/80 bg-green-50 text-green-800 hover:bg-green-100',
      red: 'ring-red-300 bg-red-100 text-red-900 hover:bg-red-200',
      indigo: 'ring-indigo-200/80 bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
    };

    const activeRing: Record<ExploreTone, string> = {
      slate: 'ring-slate-300',
      orange: 'ring-orange-300',
      blue: 'ring-sky-300',
      violet: 'ring-violet-300',
      emerald: 'ring-emerald-300',
      teal: 'ring-teal-300',
      amber: 'ring-amber-300',
      rose: 'ring-rose-300',
      green: 'ring-green-300',
      red: 'ring-red-400',
      indigo: 'ring-indigo-300',
    };

    return `${base} ${map[tone]}${activeBoost} ${active ? activeRing[tone] : ''}`;
  }

  cardTone(tone: ExploreTone): CardTone {
    const map: Record<ExploreTone, CardTone> = {
      slate: 'slate',
      orange: 'orange',
      blue: 'blue',
      violet: 'violet',
      emerald: 'emerald',
      teal: 'teal',
      amber: 'amber',
      rose: 'rose',
      green: 'green',
      red: 'red',
      indigo: 'indigo',
    };
    return map[tone];
  }

  trackBlock = (_: number, b: ExploreBlock) => b.key;

  // ✅ FIX: track by id (nema NG0955)
  trackItem = (_: number, it: ExploreItemRef) => it.id;
}
