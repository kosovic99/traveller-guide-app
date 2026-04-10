export type SeoEntry = {
  title: string;
  description: string;
  name?: string;
  slug?: string;
  citySlug?: string;
  cityName?: string;
};

export type SeoJsonFile = {
  version: string;
  baseUrl: string;
  count: number;
  items: Record<string, SeoEntry>;
};
