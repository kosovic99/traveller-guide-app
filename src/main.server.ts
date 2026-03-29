import { provideZoneChangeDetection } from "@angular/core";
import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { serverConfig } from "./app/app.config.server";
export default function bootstrap(context: BootstrapContext) {
    return bootstrapApplication(AppComponent, {...serverConfig, providers: [provideZoneChangeDetection(), ...serverConfig.providers]}, context);
}
