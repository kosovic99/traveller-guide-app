import { Category, City } from "./domains";

export interface CategorySeedMeta {
  entity: "city";
  top: number;
  categories_count: number;
  cities_count: number;
  links_count: number;
  categoriesCount?: number;
  citiesCount?: number;
  linksCount?: number;
}

export interface CategorySeedResponse {
  meta: CategorySeedMeta;

  categories: Category[];

  citiesById: Record<string, City>;

  categoryCityIds: Record<string, number[]>;

  categoryMeta?: Record<string, { total: number; topIds: number[] }>;
}
