import {
  CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnChanges,
  AfterViewInit,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { SwiperContainer } from 'swiper/element';
import { SwiperOptions } from 'swiper/types';
import { Attraction } from '../../models/domains';

@Component({
  selector: 'app-custom-swiper',
  standalone: true,
  template: `
    <div class="relative">
      <swiper-container
        #swiperRef
        init="false"
        class="swiper-container block w-full"
      >
        @for (place of places; track (place.slug ?? place.id ?? $index)) {
          <swiper-slide>
            <article class="attraction-card bg-white rounded-3xl shadow-md px-4 py-5 sm:px-6 sm:py-6">
              <div class="attraction-body">
                <img
                  class="attraction-image"
                  [src]="getImageSrc(place?.foto ?? null)"
                  [alt]="place?.name ?? ''"
                  (error)="onImgError($event)"
                />
                <h2 class="text-xl font-semibold text-gray-900 mb-2">
                  {{ place.name }}
                </h2>
                <p
                  class="text-sm sm:text-[15px] leading-relaxed text-gray-700"
                  [innerHTML]="place.description"
                ></p>
              </div>
            </article>
          </swiper-slide>
        }
      </swiper-container>

      <!-- strelice (vezane na ovu instancu) -->
      <button
        type="button"
        [attr.id]="prevBtnId"
        class="btn-swiper absolute left-0 top-1/2 -translate-y-1/2 z-10
               bg-white/90 hover:bg-white text-gray-800 font-semibold px-3 py-2 rounded-full shadow"
      >
        ‹
      </button>

      <button
        type="button"
        [attr.id]="nextBtnId"
        class="btn-swiper absolute right-0 top-1/2 -translate-y-1/2 z-10
               bg-white/90 hover:bg-white text-gray-800 font-semibold px-3 py-2 rounded-full shadow"
      >
        ›
      </button>
    </div>
  `,
  styleUrls: ['./custom-swiper.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CustomSwiperComponent implements AfterViewInit, OnChanges {
  @Input() places: Attraction[] = [];

  @Input() getImageSrc: (foto: string | null) => string = (f) => f ?? '';

  // ✅ fallback slika (možeš promijeniti)
  @Input() fallbackImg = '/assets/traveller-guide-logo.svg';

  @ViewChild('swiperRef', { read: ElementRef })
  private swiperRef?: ElementRef<SwiperContainer>;

  // unique IDs po instanci, da navigation ne “puca” kad ima više karusela
  private readonly uid = `sw-${Math.random().toString(36).slice(2, 10)}`;
  readonly prevBtnId = `${this.uid}-prev`;
  readonly nextBtnId = `${this.uid}-next`;

  private initialized = false;

  ngAfterViewInit(): void {
    this.initOrUpdateSwiper();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // kada se places promijeni nakon API poziva
    if (changes['places'] && this.initialized) {
      this.initOrUpdateSwiper(true);
    }
  }

  private initOrUpdateSwiper(forceReinit = false): void {
    const el = this.swiperRef?.nativeElement;
    if (!el) return;

    const totalSlides = this.places?.length ?? 0;

    // za malo slajdova ugasi loop i po želji sakrij strelice (ovdje ostaju, ali neće “rušiti”)
    const opts: SwiperOptions = {
      slidesPerView: 1.1,
      centeredSlides: true,
      spaceBetween: 16,
      loop: totalSlides > 2,
      navigation: totalSlides > 1
        ? {
            enabled: true,
            nextEl: `#${this.nextBtnId}`,
            prevEl: `#${this.prevBtnId}`,
          }
        : false,
      breakpoints: {
        768: { slidesPerView: 1.4, spaceBetween: 24 },
        1024: { slidesPerView: 1.6, spaceBetween: 32 },
      },
    };

    // Ako ponovo inicijalizuješ, prvo “resetuj” (Swiper element zna da se zbuni)
    if (forceReinit && this.initialized) {
      try {
        // @ts-ignore - swiper property postoji runtime
        el.swiper?.destroy?.(true, true);
      } catch {}
      this.initialized = false;
    }

    Object.assign(el, opts);

    if (!this.initialized) {
      el.initialize();
      this.initialized = true;
    } else {
      // update (kad se promijene places)
      try {
        // @ts-ignore
        el.swiper?.update?.();
      } catch {}
    }
  }

  onImgError(e: Event): void {
    const img = e.target as HTMLImageElement | null;
    if (!img) return;

    if (img.dataset['fallbackApplied'] === '1') return;
    img.dataset['fallbackApplied'] = '1';
    img.src = this.fallbackImg;
  }
}
