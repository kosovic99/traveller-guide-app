import { environment } from '../../environment/environment';

export function buildSeoPath(path: string): string {
  const cleanPath = (path || '')
    .split('?')[0]
    .split('#')[0]
    .replace(/^\/+|\/+$/g, '');

  return cleanPath ? `/${cleanPath}/` : '/';
}

export function buildSeoUrl(path: string): string {
  const base = environment.siteUrl.replace(/\/+$/, '');
  const finalPath = buildSeoPath(path);
  return finalPath === '/' ? `${base}/` : `${base}${finalPath}`;
}
