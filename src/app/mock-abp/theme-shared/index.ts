/**
 * Mock @abp/ng.theme.shared — provides ConfirmationService and ToasterService.
 * Uses browser confirm() / alert() as stand-ins.
 */
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export namespace Confirmation {
    export enum Status {
        confirm = 'confirm',
        reject = 'reject',
        dismiss = 'dismiss',
    }
}

@Injectable({ providedIn: 'root' })
export class ConfirmationService {
    warn(
        message: string,
        title: string,
        options?: { messageLocalizationParams?: any[] }
    ): Observable<Confirmation.Status> {
        const msg = message.startsWith('::') ? message.substring(2) : message;
        const ttl = title.startsWith('::') ? title.substring(2) : title;
        const params = options?.messageLocalizationParams || [];
        let text = msg;
        params.forEach((p: any, i: number) => {
            text = text.replace(`{${i}}`, String(p));
        });
        const result = window.confirm(`${ttl}\n\n${text}`);
        return of(
            result ? Confirmation.Status.confirm : Confirmation.Status.reject
        );
    }
}

@Injectable({ providedIn: 'root' })
export class ToasterService {
    success(message: string): void {
        const msg = message.startsWith('::') ? message.substring(2) : message;
        console.log(`%c✓ ${msg}`, 'color: #50cd89; font-weight: bold;');
    }

    error(message: string): void {
        const msg = message.startsWith('::') ? message.substring(2) : message;
        console.error(`✗ ${msg}`);
    }

    info(message: string): void {
        const msg = message.startsWith('::') ? message.substring(2) : message;
        console.info(`ℹ ${msg}`);
    }
}
