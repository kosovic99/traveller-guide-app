import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, Observable, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith, switchMap, tap } from 'rxjs/operators';

import { SearchService } from '../../services/search.service';
import { SearchItem } from '../../models/models';

@Component({
  selector: 'app-header-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './search-component.component.html',
})
export class HeaderSearchComponent {
  @Output() itemSelected = new EventEmitter<SearchItem>();

  term = '';
  open = false;

  activeIndex = -1;
  private latestItems: SearchItem[] = [];

  private readonly term$ = new Subject<string>();

  results$: Observable<SearchItem[]> = this.term$.pipe(
    startWith(''),
    map((t) => (t ?? '').trim()),
    debounceTime(120),
    distinctUntilChanged(),
    switchMap((t) => (t.length >= 3 ? this.search.searchPrefix(t, 10, 3) : of([]))),
    tap((items) => {
      this.latestItems = items ?? [];
      const shouldOpen = this.term.trim().length >= 3 && this.latestItems.length > 0;
      this.open = shouldOpen;
      this.activeIndex = shouldOpen ? 0 : -1;
    })
  );

  constructor(
    private search: SearchService,
    private router: Router
  ) {}

  onInput() {
    this.term$.next(this.term);
  }

  onFocus() {
    if (this.term.trim().length >= 3) {
      this.open = true;
      this.term$.next(this.term);
    }
  }

  onBlur() {
    setTimeout(() => (this.open = false), 120);
  }

  onKeydown(e: KeyboardEvent) {
    if (!this.open && this.latestItems.length && this.term.trim().length >= 3) {
      this.open = true;
    }
    if (!this.open) return;

    if (e.key === 'Escape') {
      this.open = false;
      return;
    }

    if (!this.latestItems.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.activeIndex = (this.activeIndex + 1) % this.latestItems.length;
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.activeIndex = (this.activeIndex - 1 + this.latestItems.length) % this.latestItems.length;
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const item = this.latestItems[this.activeIndex];
      if (item) this.select(item);
    }
  }

select(item: SearchItem) {
  this.open = false;
  this.activeIndex = -1;
  this.latestItems = [];

  this.itemSelected.emit(item);

  let targetUrl: string | null = null;

  if (item.type === 'country' && item.countrySlug) {
    targetUrl = this.buildAppUrl(`cities/${item.countrySlug}`);
  } else if (item.type === 'city' && item.citySlug) {
    targetUrl = this.buildAppUrl(`attractions/${item.citySlug}`);
  } else if (item.type === 'attraction' && item.citySlug && item.attractionSlug) {
    targetUrl = this.buildAppUrl(`attractions/${item.citySlug}/${item.attractionSlug}`);
  }

  if (targetUrl) {
    this.router.navigateByUrl(targetUrl);
  }

  this.term = '';
  this.term$.next('');
}

  typeLabel(t: SearchItem['type']) {
    return t === 'country' ? 'Country' : t === 'city' ? 'City' : 'Attraction';
  }

  flagPath(item: Pick<SearchItem, 'countrySlug'>): string | null {
    const slug = (item.countrySlug || '').trim().toLowerCase();
    if (!slug) return null;
    return `/assets/flags/${slug}-flag-icon.svg`;
  }

  onFlagError(e: Event) {
    const img = e.target as HTMLImageElement | null;
    if (img) img.style.display = 'none';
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
