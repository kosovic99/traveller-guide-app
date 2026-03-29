export type SearchType = 'country' | 'city' | 'attraction';

export interface SearchItem {
  type: SearchType;
  title: string;

  countrySlug: string;
  citySlug?: string;
  attractionSlug?: string;

  countryName?: string;
  cityName?: string;

  flagUrl?: string;

  score?: number;
}
