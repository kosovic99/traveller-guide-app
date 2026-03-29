import { Injectable, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class JsonLdService {
  constructor(@Inject(DOCUMENT) private doc: Document) {}

  setJsonLd(id: string, data: any): void {
    const scriptId = `jsonld-${id}`;
    let el = this.doc.getElementById(scriptId) as HTMLScriptElement | null;

    if (!el) {
      el = this.doc.createElement('script');
      el.type = 'application/ld+json';
      el.id = scriptId;
      this.doc.head.appendChild(el);
    }

    el.text = JSON.stringify(data);
  }

  removeJsonLd(id: string): void {
    const el = this.doc.getElementById(`jsonld-${id}`);
    if (el?.parentNode) el.parentNode.removeChild(el);
  }
}
