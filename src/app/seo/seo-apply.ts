import { Meta, Title } from '@angular/platform-browser';

export function applyBasicSeo(
  titleSrv: Title,
  meta: Meta,
  pageTitle: string,
  description: string,
  canonical: string,
  image?: string,
  ogType: 'website' | 'article' = 'website'
): void {
  titleSrv.setTitle(pageTitle);
  meta.updateTag({ name: 'description', content: description });

  meta.updateTag({ property: 'og:title', content: pageTitle });
  meta.updateTag({ property: 'og:description', content: description });
  meta.updateTag({ property: 'og:type', content: ogType });
  meta.updateTag({ property: 'og:url', content: canonical });

  if (image) {
    meta.updateTag({ property: 'og:image', content: image });
  }
}
