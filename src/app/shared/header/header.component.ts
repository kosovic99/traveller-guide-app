import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { HeaderSearchComponent } from '../../components/search-component/search-component.component';
import { SearchItem } from '../../models/models';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
  imports: [RouterLink, RouterLinkActive, HeaderSearchComponent],
})
export class HeaderComponent {
  private router = inject(Router);

  private slugify(s: string | null | undefined): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

onItemSelected(item: SearchItem): void {
  if (!item) return;

  if (item.type === 'country') {
    const countrySlug = (item.countrySlug || this.slugify(item.title) || '').trim();
    if (!countrySlug) return;

    this.router.navigateByUrl(this.buildAppUrl(`cities/${countrySlug}`));
    return;
  }

  if (item.type === 'city') {
    const citySlug = (item.citySlug || this.slugify(item.title) || '').trim();
    if (!citySlug) return;

    this.router.navigateByUrl(this.buildAppUrl(`attractions/${citySlug}`));
    return;
  }

  const citySlug = (item.citySlug || this.slugify(item.cityName || '') || '').trim();
  if (!citySlug) return;

  const focus = (item.attractionSlug || this.slugify(item.title) || '').trim();

  this.router.navigateByUrl(
    this.buildAppUrl(`attractions/${citySlug}`, focus ? { focus } : undefined)
  );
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
