import { TestBed } from '@angular/core/testing';
import {
    HttpTestingController,
    provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import {
    CountryService,
    CountryOption,
    RestCountry,
} from './country.service';

describe('CountryService', () => {
    let service: CountryService;
    let httpMock: HttpTestingController;

    const BASE = 'https://restcountries.com/v3.1';
    const FIELDS = 'name,cca2,cca3,region,subregion,population,flags,capital';

    // ── Test data ─────────────────────────────────────────────────────────
    const mockCountries: RestCountry[] = [
        {
            name: { common: 'India', official: 'Republic of India' },
            cca2: 'IN',
            cca3: 'IND',
            region: 'Asia',
            subregion: 'Southern Asia',
            population: 1380004385,
            flags: { png: 'https://flagcdn.com/w320/in.png', svg: 'https://flagcdn.com/in.svg' },
            capital: ['New Delhi'],
        },
        {
            name: { common: 'United States', official: 'United States of America' },
            cca2: 'US',
            cca3: 'USA',
            region: 'Americas',
            subregion: 'Northern America',
            population: 329484123,
            flags: { png: 'https://flagcdn.com/w320/us.png', svg: 'https://flagcdn.com/us.svg' },
            capital: ['Washington, D.C.'],
        },
        {
            name: { common: 'Germany', official: 'Federal Republic of Germany' },
            cca2: 'DE',
            cca3: 'DEU',
            region: 'Europe',
            subregion: 'Western Europe',
            population: 83240525,
            flags: { png: 'https://flagcdn.com/w320/de.png', svg: 'https://flagcdn.com/de.svg' },
            capital: ['Berlin'],
        },
    ];

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [CountryService, provideHttpClient(), provideHttpClientTesting()],
        });
        service = TestBed.inject(CountryService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify(); // Ensure no outstanding HTTP calls
    });

    // ── getAll ────────────────────────────────────────────────────────────
    describe('getAll()', () => {
        it('should fetch all countries and map to SelectOption format', () => {
            service.getAll().subscribe((options: CountryOption[]) => {
                expect(options.length).toBe(3);
                // Sorted alphabetically
                expect(options[0].label).toBe('Germany');
                expect(options[1].label).toBe('India');
                expect(options[2].label).toBe('United States');
                // Values are cca2 codes
                expect(options[0].value).toBe('DE');
                expect(options[1].value).toBe('IN');
                expect(options[2].value).toBe('US');
                // Flags populated
                expect(options[0].flag).toContain('.svg');
            });

            const req = httpMock.expectOne(`${BASE}/all?fields=${FIELDS}`);
            expect(req.request.method).toBe('GET');
            req.flush(mockCountries);
        });

        it('should return empty array on HTTP error', () => {
            service.getAll().subscribe(options => {
                expect(options).toEqual([]);
            });

            const req = httpMock.expectOne(`${BASE}/all?fields=${FIELDS}`);
            req.flush('Server error', { status: 500, statusText: 'Internal Server Error' });
        });
    });

    // ── searchByName ──────────────────────────────────────────────────────
    describe('searchByName()', () => {
        it('should search countries by name and return mapped options', () => {
            service.searchByName('india').subscribe(options => {
                expect(options.length).toBe(1);
                expect(options[0].label).toBe('India');
                expect(options[0].value).toBe('IN');
            });

            const req = httpMock.expectOne(`${BASE}/name/india?fields=${FIELDS}`);
            expect(req.request.method).toBe('GET');
            req.flush([mockCountries[0]]);
        });

        it('should return empty array on 404 (no match)', () => {
            service.searchByName('zzzzz').subscribe(options => {
                expect(options).toEqual([]);
            });

            const req = httpMock.expectOne(`${BASE}/name/zzzzz?fields=${FIELDS}`);
            req.flush('Not Found', { status: 404, statusText: 'Not Found' });
        });
    });

    // ── getByRegion ───────────────────────────────────────────────────────
    describe('getByRegion()', () => {
        it('should filter countries by region', () => {
            const europeOnly = [mockCountries[2]]; // Germany

            service.getByRegion('europe').subscribe(options => {
                expect(options.length).toBe(1);
                expect(options[0].label).toBe('Germany');
                expect(options[0].region).toBe('Europe');
            });

            const req = httpMock.expectOne(`${BASE}/region/europe?fields=${FIELDS}`);
            expect(req.request.method).toBe('GET');
            req.flush(europeOnly);
        });
    });

    // ── getByCode ─────────────────────────────────────────────────────────
    describe('getByCode()', () => {
        it('should return a single country option by alpha code', () => {
            service.getByCode('US').subscribe(option => {
                expect(option).toBeTruthy();
                expect(option!.label).toBe('United States');
                expect(option!.value).toBe('US');
            });

            const req = httpMock.expectOne(`${BASE}/alpha/US?fields=name,cca2,flags`);
            expect(req.request.method).toBe('GET');
            req.flush([mockCountries[1]]);
        });

        it('should return null when API returns empty array', () => {
            service.getByCode('XX').subscribe(option => {
                expect(option).toBeNull();
            });

            const req = httpMock.expectOne(`${BASE}/alpha/XX?fields=name,cca2,flags`);
            req.flush([]);
        });

        it('should return null on HTTP error', () => {
            service.getByCode('ERR').subscribe(option => {
                expect(option).toBeNull();
            });

            const req = httpMock.expectOne(`${BASE}/alpha/ERR?fields=name,cca2,flags`);
            req.flush('Error', { status: 500, statusText: 'Server Error' });
        });
    });
});
