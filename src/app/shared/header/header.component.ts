import { Component, ChangeDetectionStrategy } from '@angular/core';

import { HeaderSearchComponent } from '../../components/search-component/search-component.component';
import { TgLinkDirective } from '../../seo/tg-link.directive';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [TgLinkDirective, HeaderSearchComponent],
})
export class HeaderComponent {}
