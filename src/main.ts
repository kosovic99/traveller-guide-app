import { provideZoneChangeDetection } from "@angular/core";
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { clientConfig } from './app/app.config.client';
import { register as registerSwiperElements } from 'swiper/element/bundle';

registerSwiperElements();

bootstrapApplication(AppComponent, {...clientConfig, providers: [provideZoneChangeDetection(), ...clientConfig.providers]}).catch(console.error);
