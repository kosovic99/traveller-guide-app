import attractionsSeo from './data/traveller-guide-seo-attractions.json';
import citiesSeo from './data/traveller-guide-seo-cities.json';
import countriesSeo from './data/traveller-guide-seo-countries.json';
import categoriesSeo from './data/traveller-guide-seo-categories.json';

import { SeoEntry, SeoJsonFile } from './seo.types';

const a = attractionsSeo as SeoJsonFile;
const c = citiesSeo as SeoJsonFile;
const co = countriesSeo as SeoJsonFile;
const cat = categoriesSeo as SeoJsonFile;

const SEO_INDEX: Record<string, SeoEntry> = {
  ...a.items,
  ...c.items,
  ...co.items,
  ...cat.items,
};

export function getSeoEntry(path: string): SeoEntry | null {
  return SEO_INDEX[path] ?? null;
}
