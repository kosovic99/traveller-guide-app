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

  onItemSelected(item: SearchItem) {
    if (!item) return;

    // ✅ 1) COUNTRY -> /cities/:countrySlug
    if (item.type === 'country') {
      const countrySlug = item.countrySlug || this.slugify(item.title);
      if (!countrySlug) return;

      this.router.navigate(['/cities', countrySlug]);
      return;
    }

    // ✅ 2) CITY -> /attractions/:citySlug
    if (item.type === 'city') {
      const citySlug = item.citySlug || this.slugify(item.title);
      if (!citySlug) return;

      this.router.navigate(['/attractions', citySlug]);
      return;
    }

    // ✅ 3) ATTRACTION -> /attractions/:citySlug?focus=:attractionSlug
    const citySlug = item.citySlug || this.slugify(item.cityName || '');
    if (!citySlug) return;

    const focus = item.attractionSlug || this.slugify(item.title);
    this.router.navigate(['/attractions', citySlug], {
      queryParams: focus ? { focus } : undefined,
    });
  }
}
