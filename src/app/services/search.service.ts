import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { DataCacheService } from './data-cache.service';
import { SearchItem } from './../models/models';

@Injectable({ providedIn: 'root' })
export class SearchService {
  constructor(private cache: DataCacheService) {
  }

  private norm(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  searchPrefix(term: string, limitTotal = 10, minChars = 3): Observable<SearchItem[]> {
  const q = this.norm(term);

  return this.cache.getIndex().pipe(
    map((all) => {
      if (q.length < minChars) return [];

      const items = all ?? [];
      const out: (SearchItem & { score: number })[] = [];
      const used = new Set<string>();

      const keyOf = (x: SearchItem) =>
        `${x.type}:${x.countrySlug}:${x.citySlug ?? ''}:${x.attractionSlug ?? ''}:${x.title}`;

      const push = (x: SearchItem, score: number) => {
        const k = keyOf(x);
        if (used.has(k)) return;
        used.add(k);
        out.push({ ...x, score });
      };

      // 1) PREFIX hits
      for (const item of items) {
        const titleN = this.norm(item.title);
        if (!titleN.startsWith(q)) continue;

        const score = 1000 - Math.min(titleN.length, 200);
        push(item, score);
      }
      // if not enough, than 2) INFIX hits
      if (out.length < limitTotal) {
        for (const item of items) {
          const titleN = this.norm(item.title);
          if (titleN.startsWith(q)) continue;
          if (!titleN.includes(q)) continue;

          const score = 600 - Math.min(titleN.length, 200);
          push(item, score);

          if (out.length >= limitTotal) break;
        }
      }

      return out
        .sort((a, b) => b.score - a.score)
        .slice(0, limitTotal);
    })
  );
}
}
