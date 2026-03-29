import { Routes } from '@angular/router';

import { HomeComponent } from '../home/home.component';
import { CountriesViewComponent } from '../pages/countries-view/countries-view.component';
import { CountryCitiesViewComponent } from '../pages/country-cities-view/country-cities-view.component';
import { AttractionViewComponent } from '../pages/attraction-view/attraction-view.component';
import { CategoryCitiesViewComponent } from '../pages/category-cities-view/category-cities-view.component';

import { PageNotFoundComponent } from '../shared/global/page-not-found';
import { LegalNoticePage } from '../shared/footer/footer-pages/legal-notice.page';
import { PrivacyCookiesPage } from '../shared/footer/footer-pages/privacy-cookies.page';
import { CookieSettingsPageComponent } from '../shared/footer/footer-pages/cookie-settings.page';
import { AttractionDetailComponent } from '../pages/attraction-detail/attraction-detail.component';


export const routes: Routes = [
  {
    path: '',
    component: HomeComponent,
    title: 'travel guide, city guide, things to do - Traveller Guide'
  },

  { path: 'attractions/:citySlug/:attractionSlug', component: AttractionDetailComponent },
  { path: 'countries', component: CountriesViewComponent },
  { path: 'cities/:countrySlug', component: CountryCitiesViewComponent },
  { path: 'attractions/:citySlug', component: AttractionViewComponent },

  { path: 'categories/:categorySlug', component: CategoryCitiesViewComponent },

  { path: 'privacy', component: PrivacyCookiesPage },
  { path: 'cookie-settings', component: CookieSettingsPageComponent },
  { path: 'legal-notice', component: LegalNoticePage },

  { path: '**', component: PageNotFoundComponent },
];
