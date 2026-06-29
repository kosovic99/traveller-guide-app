import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { fetchApiJson } from '../api/api-fetch';
import type { ApiPrerenderRoutesDto } from '../api/traveller-guide-api.types';

type PrerenderPayload = {
  countries: Array<{ countrySlug: string }>;
  cities: Array<{ citySlug: string }>;
  attractions: Array<{ citySlug: string; attractionSlug: string }>;
  categories: Array<{ categorySlug: string }>;
};

let cachedPayload: PrerenderPayload | null = null;

async function getPrerenderPayload(): Promise<PrerenderPayload> {
  if (cachedPayload) return cachedPayload;

  const data = await fetchApiJson<ApiPrerenderRoutesDto>('/prerender/routes', {
    headers: {
      'user-agent': 'TravellerGuidePrerender/1.0',
    },
  });

  const payload: PrerenderPayload = {
    countries: (data.countries ?? []).filter(hasCountrySlug),
    cities: (data.cities ?? []).filter(hasCitySlug),
    attractions: (data.attractions ?? []).filter(hasAttractionRoute),
    categories: (data.categories ?? []).filter(hasCategorySlug),
  };

  cachedPayload = payload;
  return payload;
}

function hasCountrySlug(route: { countrySlug?: string }): route is { countrySlug: string } {
  return !!route.countrySlug;
}

function hasCitySlug(route: { citySlug?: string }): route is { citySlug: string } {
  return !!route.citySlug;
}

function hasAttractionRoute(
  route: { citySlug?: string; attractionSlug?: string }
): route is { citySlug: string; attractionSlug: string } {
  return !!route.citySlug && !!route.attractionSlug;
}

function hasCategorySlug(route: { categorySlug?: string }): route is { categorySlug: string } {
  return !!route.categorySlug;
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
