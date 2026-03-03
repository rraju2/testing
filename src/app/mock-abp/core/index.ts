/**
 * Mock @abp/ng.core — provides LocalizationService and LocalizationModule
 * with an abpLocalization pipe that passes through the key as-is.
 */
import { Injectable, NgModule, Pipe, PipeTransform } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LocalizationService {
    instant(key: string, ..._args: any[]): string {
        // Strip leading '::' used by ABP convention, return plain text
        return key.startsWith('::') ? key.substring(2) : key;
    }
}

@Pipe({ name: 'abpLocalization', standalone: true })
export class AbpLocalizationPipe implements PipeTransform {
    transform(key: string, ..._args: any[]): string {
        return key.startsWith('::') ? key.substring(2) : key;
    }
}

@NgModule({
    imports: [AbpLocalizationPipe],
    exports: [AbpLocalizationPipe],
})
export class LocalizationModule { }
