import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';

/**
 * Response shape from https://restcountries.com/v3.1
 * (only the fields we use)
 */
export interface RestCountry {
    name: {
        common: string;
        official: string;
    };
    cca2: string;   // 2-letter country code  (e.g. "US")
    cca3: string;   // 3-letter country code  (e.g. "USA")
    region: string;
    subregion?: string;
    population: number;
    flags: {
        png: string;
        svg: string;
        alt?: string;
    };
    capital?: string[];
}

/**
 * Lightweight DTO used by the abp-smart-select component.
 */
export interface CountryOption {
    label: string;   // Country common name
    value: string;   // cca2 code (unique identifier)
    flag?: string;    // SVG flag URL (bonus)
    region?: string;
}

/**
 * CountryService — calls the free RestCountries v3.1 API.
 *
 * Base URL: https://restcountries.com/v3.1
 *
 * Endpoints used:
 *   GET /all?fields=name,cca2,cca3,region,subregion,population,flags,capital
 *   GET /name/{name}?fields=name,cca2,cca3,region,flags
 *   GET /alpha/{code}?fields=name,cca2,flags
 */
@Injectable({ providedIn: 'root' })
export class CountryService {
    private http = inject(HttpClient);
    private baseUrl = 'https://restcountries.com/v3.1';
    private fields = 'name,cca2,cca3,region,subregion,population,flags,capital';

    // ── GET all countries ─────────────────────────────────────────────────
    getAll(): Observable<CountryOption[]> {
        return this.http
            .get<RestCountry[]>(`${this.baseUrl}/all?fields=${this.fields}`)
            .pipe(
                map(countries => this.mapToOptions(countries)),
                catchError(err => {
                    console.error('CountryService.getAll failed:', err);
                    return of([]);
                })
            );
    }

    // ── GET search by name (server-side filtering) ────────────────────────
    searchByName(name: string): Observable<CountryOption[]> {
        return this.http
            .get<RestCountry[]>(
                `${this.baseUrl}/name/${encodeURIComponent(name)}?fields=${this.fields}`
            )
            .pipe(
                map(countries => this.mapToOptions(countries)),
                catchError(err => {
                    // 404 means "no match" — return empty array rather than error
                    if (err.status === 404) return of([]);
                    console.error('CountryService.searchByName failed:', err);
                    return of([]);
                })
            );
    }

    // ── GET by region (e.g. "europe", "asia") ─────────────────────────────
    getByRegion(region: string): Observable<CountryOption[]> {
        return this.http
            .get<RestCountry[]>(
                `${this.baseUrl}/region/${encodeURIComponent(region)}?fields=${this.fields}`
            )
            .pipe(
                map(countries => this.mapToOptions(countries)),
                catchError(err => {
                    console.error('CountryService.getByRegion failed:', err);
                    return of([]);
                })
            );
    }

    // ── GET single country by alpha code ──────────────────────────────────
    getByCode(code: string): Observable<CountryOption | null> {
        return this.http
            .get<RestCountry[]>(
                `${this.baseUrl}/alpha/${encodeURIComponent(code)}?fields=name,cca2,flags`
            )
            .pipe(
                map(countries =>
                    countries.length
                        ? {
                            label: countries[0].name.common,
                            value: countries[0].cca2,
                            flag: countries[0].flags?.svg,
                        }
                        : null
                ),
                catchError(err => {
                    console.error('CountryService.getByCode failed:', err);
                    return of(null);
                })
            );
    }

    // ── Raw API response (for advanced usage) ─────────────────────────────
    getAllRaw(): Observable<RestCountry[]> {
        return this.http
            .get<RestCountry[]>(`${this.baseUrl}/all?fields=${this.fields}`)
            .pipe(catchError(() => of([])));
    }

    // ── Mapper ────────────────────────────────────────────────────────────
    private mapToOptions(countries: RestCountry[]): CountryOption[] {
        return countries
            .map(c => ({
                label: c.name.common,
                value: c.cca2,
                flag: c.flags?.svg,
                region: c.region,
            }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }
}
