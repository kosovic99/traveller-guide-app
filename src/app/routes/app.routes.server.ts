import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { environment } from '../../environment/environment';

const API = environment.siteUrl + '/v1/api/prerender/routes';

type PrerenderPayload = {
  countries: Array<{ countrySlug: string }>;
  cities: Array<{ citySlug: string }>;
  attractions: Array<{ citySlug: string; attractionSlug: string }>;
  categories: Array<{ categorySlug: string }>;
};

let cachedPayload: PrerenderPayload | null = null;

async function getPrerenderPayload(): Promise<PrerenderPayload> {
  if (cachedPayload) return cachedPayload;

  const res = await fetch(API, {
    headers: {
      accept: 'application/json',
      'user-agent': 'TravellerGuidePrerender/1.0',
    },
  });

  if (!res.ok) {
    throw new Error(`Prerender API failed: ${res.status} ${res.statusText}`);
  }

  cachedPayload = (await res.json()) as PrerenderPayload;
  return cachedPayload;
}

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'countries', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'cookie-settings', renderMode: RenderMode.Prerender },
  { path: 'legal-notice', renderMode: RenderMode.Prerender },

  {
    path: 'cities/:countrySlug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Client,
    async getPrerenderParams() {
      const data = await getPrerenderPayload();
      return data.countries;
    },
  },
  {
    path: 'attractions/:citySlug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Client,
    async getPrerenderParams() {
      const data = await getPrerenderPayload();
      return data.cities;
    },
  },
  {
    path: 'attractions/:citySlug/:attractionSlug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Client,
    async getPrerenderParams() {
      const data = await getPrerenderPayload();
      return data.attractions;
    },
  },
  {
    path: 'categories/:categorySlug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Client,
    async getPrerenderParams() {
      const data = await getPrerenderPayload();
      return data.categories;
    },
  },

  { path: '**', renderMode: RenderMode.Client },
];
