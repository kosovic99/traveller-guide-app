import { environment } from '../../environment/environment';

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

/**
 * Central URL policy for Traveller Guide:
 *
 * Public HTML routes:
 *   /countries/
 *   /cities/austria/
 *   /attractions/vienna/
 *   /attractions/vienna/schonbrunn-palace/
 *   /categories/culture/
 *
 * API/assets/static files:
 *   /v1/api/...
 *   /assets/logo.png
 *   /robots.txt
 *   /sitemap.xml
 *
 * SEO rule:
 * - canonical URLs should never contain query strings or fragments
 * - public route URLs should always end with trailing slash
 */

const FILE_EXTENSION_RE = /\.[a-z0-9]{1,12}$/i;

const NO_TRAILING_SLASH_PREFIXES = [
  'v1',
  'api',
  'assets',
];

export function getSiteBaseUrl(): string {
  return environment.siteUrl.replace(/\/+$/, '');
}

/**
 * Normalizes any path-like input into a clean internal path without:
 * - domain
 * - query string
 * - hash
 * - leading/trailing slash
 *
 * Examples:
 *   "/attractions/vienna/" -> "attractions/vienna"
 *   "https://www.traveller-guide.com/cities/austria/?x=1" -> "cities/austria"
 *   "/" -> ""
 */
export function normalizePath(path: string | null | undefined): string {
  const raw = (path ?? '').trim();

  if (!raw || raw === '/') {
    return '';
  }

  let pathname = raw;

  // Handles absolute URLs safely.
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      pathname = url.pathname;
    } catch {
      pathname = raw;
    }
  }

  return pathname
    .split('?')[0]
    .split('#')[0]
    .replace(/\\/g, '/')
    .replace(/\/index\.html$/i, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
}

function isFileLikePath(cleanPath: string): boolean {
  const lastSegment = cleanPath.split('/').pop() ?? '';
  return FILE_EXTENSION_RE.test(lastSegment);
}

function shouldKeepWithoutTrailingSlash(cleanPath: string): boolean {
  if (!cleanPath) return false;

  const firstSegment = cleanPath.split('/')[0]?.toLowerCase() ?? '';

  if (NO_TRAILING_SLASH_PREFIXES.includes(firstSegment)) {
    return true;
  }

  return isFileLikePath(cleanPath);
}

function buildQueryString(queryParams?: QueryParams): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(queryParams ?? {})) {
    if (value === undefined || value === null) continue;

    const str = String(value).trim();
    if (!str) continue;

    params.set(key, str);
  }

  return params.toString();
}

/**
 * Builds a relative app URL for internal navigation and href attributes.
 *
 * Use this for:
 * - router.navigateByUrl(...)
 * - [href]
 * - custom SEO-safe link directives
 *
 * Examples:
 *   buildAppPath('countries') -> "/countries/"
 *   buildAppPath('/cities/austria') -> "/cities/austria/"
 *   buildAppPath('/attractions/vienna/schonbrunn-palace') -> "/attractions/vienna/schonbrunn-palace/"
 *   buildAppPath('categories/culture', { page: 2 }) -> "/categories/culture/?page=2"
 */
export function buildAppPath(
  path: string,
  queryParams?: QueryParams
): string {
  const cleanPath = normalizePath(path);

  const finalPath = !cleanPath
    ? '/'
    : shouldKeepWithoutTrailingSlash(cleanPath)
      ? `/${cleanPath}`
      : `/${cleanPath}/`;

  const qs = buildQueryString(queryParams);

  return qs ? `${finalPath}?${qs}` : finalPath;
}

/**
 * Builds an absolute app URL.
 *
 * Use this for:
 * - absolute links
 * - share URLs
 * - redirects if needed
 *
 * Example:
 *   buildAbsoluteAppUrl('cities/austria')
 *   -> "https://www.traveller-guide.com/cities/austria/"
 */
export function buildAbsoluteAppUrl(
  path: string,
  queryParams?: QueryParams
): string {
  return `${getSiteBaseUrl()}${buildAppPath(path, queryParams)}`;
}

/**
 * Builds the canonical SEO path.
 *
 * Important:
 * - query strings are stripped
 * - hash fragments are stripped
 * - public routes end with trailing slash
 *
 * This function is compatible with your SEO JSON registry keys.
 *
 * Example:
 *   buildSeoPath('/attractions/vienna/schonbrunn-palace?x=1')
 *   -> "/attractions/vienna/schonbrunn-palace/"
 */
export function buildSeoPath(path: string): string {
  return buildAppPath(path).split('?')[0];
}

/**
 * Builds the absolute canonical SEO URL.
 *
 * Use this for:
 * - canonical
 * - og:url
 * - JSON-LD url
 * - sitemap URL generation
 *
 * Example:
 *   buildSeoUrl('/attractions/vienna/schonbrunn-palace')
 *   -> "https://www.traveller-guide.com/attractions/vienna/schonbrunn-palace/"
 */
export function buildSeoUrl(path: string): string {
  return `${getSiteBaseUrl()}${buildSeoPath(path)}`;
}

/**
 * Alias for readability in components/services.
 */
export const buildCanonicalUrl = buildSeoUrl;

/**
 * Builds an absolute asset URL.
 *
 * Use this for:
 * - og:image
 * - JSON-LD image
 *
 * Examples:
 *   buildAbsoluteAssetUrl('/assets/logo.png')
 *   -> "https://www.traveller-guide.com/assets/logo.png"
 *
 *   buildAbsoluteAssetUrl('https://cdn.example.com/img.jpg')
 *   -> "https://cdn.example.com/img.jpg"
 */
export function buildAbsoluteAssetUrl(path: string | null | undefined): string {
  const raw = (path ?? '').trim();

  if (!raw) {
    return '';
  }

  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }

  const clean = raw
    .split('#')[0]
    .replace(/^\/+/, '');

  return `${getSiteBaseUrl()}/${clean}`;
}
