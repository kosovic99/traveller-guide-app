export interface Country {
  id: number;
  name: string;
  slug?: string | null;
  foto?: string | null;
  flag?: string | null;
  description?: string | null;

  city_count?: number;
  attraction_count?: number;
  cityCount?: number;
  attractionCount?: number;
}

export interface City {
  id: number;
  countryId: number;

  name: string;
  slug: string;

  description?: string | null;
  foto?: string | null;
  rating?: string | null;

  country?: {
    id?: number;
    name?: string;
    slug: string;
    flag?: string | null;
  } | null;

  attractions?: Attraction[];
  attraction_count?: number;
  attractionCount?: number;
  countryName?: string;
  countrySlug?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface Attraction {
  id: number;
  cityId: number;

  name: string;
  slug: string;

  description?: string | null;
  foto?: string | null;

  city?: City;

  createdAt?: string | null;
  updatedAt?: string | null;
}

export type CategoryEntity = 'city' | 'attraction' | 'both';

export type CategoryTone =
  | 'slate' | 'gray' | 'zinc' | 'neutral' | 'stone'
  | 'red' | 'orange' | 'amber' | 'yellow' | 'lime'
  | 'green' | 'emerald' | 'teal' | 'cyan' | 'sky'
  | 'blue' | 'indigo' | 'violet' | 'purple' | 'fuchsia'
  | 'pink' | 'rose';

export interface Category {
  id?: number;
  entity: CategoryEntity;
  name: string;
  slug: string;
  tone: CategoryTone;

  isPublic?: boolean;
  sortOrder?: number;
}
