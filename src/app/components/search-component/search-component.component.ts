import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, Observable, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith, switchMap, tap } from 'rxjs/operators';

import { SearchService } from '../../services/search.service';
import { SearchItem } from '../../models/models';
import { buildAppPath } from '../../seo/seo-path';

@Component({
  selector: 'app-header-search',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './search-component.component.html',
})
export class HeaderSearchComponent {
  readonly term = signal('');
  readonly open = signal(false);
  readonly activeIndex = signal(-1);
  private readonly latestItems = signal<SearchItem[]>([]);

  private readonly term$ = new Subject<string>();

  results$: Observable<SearchItem[]> = this.term$.pipe(
    startWith(''),
    map((t) => (t ?? '').trim()),
    debounceTime(120),
    distinctUntilChanged(),
    switchMap((t) => (t.length >= 3 ? this.search.searchPrefix(t, 10, 3) : of([]))),
    tap((items) => {
      this.latestItems.set(items ?? []);
      const shouldOpen = this.term().trim().length >= 3 && this.latestItems().length > 0;
      this.open.set(shouldOpen);
      this.activeIndex.set(shouldOpen ? 0 : -1);
    })
  );

  constructor(private search: SearchService) {}

  onInput(value: string): void {
    this.term.set(value);
    this.term$.next(value);
  }

  onFocus(): void {
    if (this.term().trim().length >= 3) {
      this.open.set(true);
      this.term$.next(this.term());
    }
  }

  onBlur(): void {
    setTimeout(() => this.open.set(false), 120);
  }

  onKeydown(e: KeyboardEvent): void {
    const latestItems = this.latestItems();
    if (!this.open() && latestItems.length && this.term().trim().length >= 3) {
      this.open.set(true);
    }
    if (!this.open()) return;

    if (e.key === 'Escape') {
      this.open.set(false);
      return;
    }

    if (!latestItems.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.activeIndex.update((index) => (index + 1) % latestItems.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.activeIndex.update((index) => (index - 1 + latestItems.length) % latestItems.length);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const item = latestItems[this.activeIndex()];
      if (item) this.select(item);
    }
  }

  select(item: SearchItem): void {
    const targetUrl = this.targetUrl(item);
    if (!targetUrl) return;

    this.open.set(false);
    this.activeIndex.set(-1);
    this.latestItems.set([]);
    this.term.set('');
    this.term$.next('');

    window.location.assign(targetUrl);
  }

  targetUrl(item: SearchItem): string | null {
    if (item.type === 'country' && item.countrySlug) {
      return buildAppPath(`cities/${item.countrySlug}`);
    }

    if (item.type === 'city' && item.citySlug) {
      return buildAppPath(`attractions/${item.citySlug}`);
    }

    if (item.type === 'attraction' && item.citySlug && item.attractionSlug) {
      return buildAppPath(`attractions/${item.citySlug}/${item.attractionSlug}`);
    }

    return null;
  }

  typeLabel(t: SearchItem['type']): string {
    return t === 'country' ? 'Country' : t === 'city' ? 'City' : 'Attraction';
  }

  flagPath(item: Pick<SearchItem, 'countrySlug'>): string | null {
    const slug = (item.countrySlug || '').trim().toLowerCase();
    if (!slug) return null;
    return `/assets/flags/${slug}-flag-icon.svg`;
  }

  onFlagError(e: Event): void {
    const img = e.target as HTMLImageElement | null;
    if (img) img.style.display = 'none';
  }

}
