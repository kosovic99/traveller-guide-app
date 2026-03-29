import { InjectionToken } from '@angular/core';

export type AdsenseFlag = {
  adsense: boolean;
};

declare global {
  interface Window {
    __TG_FLAGS__?: Partial<AdsenseFlag>;
  }
}

export const ADS_FLAG = new InjectionToken<AdsenseFlag>('ADS_FLAG', {
  providedIn: 'root',
  factory: () => {
    const w = typeof window !== 'undefined' ? window : undefined;

    return {
      // default false ako nije definisano
      adsense: !!w?.__TG_FLAGS__?.adsense,
    };
  },
});
