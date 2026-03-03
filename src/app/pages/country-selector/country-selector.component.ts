import { Component, OnInit, signal, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, catchError } from 'rxjs';
import { throwError } from 'rxjs';

import {
    AbpSmartSelectComponent,
    SelectOption,
} from '../../shared/components/abp-smart-select/abp-smart-select.component';
import { CountryService } from '../../shared/services/country.service';

@Component({
    selector: 'app-country-selector',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, AbpSmartSelectComponent],
    template: `
    <div class="container mt-4">
      <div class="card shadow-sm">
        <div class="card-header bg-primary text-white">
          <h4 class="card-title mb-0">
            <i class="fa fa-globe me-2"></i>
            Country Selector — External API Demo
          </h4>
          <small class="text-white-50">
            Using https://restcountries.com/v3.1
          </small>
        </div>

        <div class="card-body">
          <form [formGroup]="form">

            <!-- ═══ 1. Multi-Select Countries ═══ -->
            <div class="mb-4">
              <abp-smart-select
                formControlName="visitedCountries"
                label="Countries You've Visited"
                [options]="countryOptions"
                [isLoading]="isLoading"
                [multiSelect]="true"
                [allowAdd]="false"
                (remoteSearch)="onRemoteSearch($event)"
                [placeholder]="isLoading() ? 'Loading countries...' : 'Search and select countries...'"
              ></abp-smart-select>
            </div>

            <!-- ═══ 2. Single-Select Country ═══ -->
            <div class="mb-4">
              <abp-smart-select
                formControlName="nationality"
                label="Nationality"
                [options]="countryOptions"
                [isLoading]="isLoading"
                [multiSelect]="false"
                [allowAdd]="false"
                [placeholder]="'Choose your nationality...'"
              ></abp-smart-select>
            </div>

            <!-- ═══ 3. Region Filter ═══ -->
            <div class="mb-4">
              <label class="form-label fw-semibold">Filter by Region</label>
              <div class="btn-group d-flex flex-wrap gap-1" role="group">
                @for (region of regions; track region) {
                  <button
                    type="button"
                    class="btn btn-sm"
                    [class.btn-primary]="activeRegion() === region"
                    [class.btn-outline-secondary]="activeRegion() !== region"
                    (click)="filterByRegion(region)"
                  >
                    {{ region }}
                  </button>
                }
                <button
                  type="button"
                  class="btn btn-sm btn-outline-dark"
                  (click)="loadAllCountries()"
                >
                  Show All
                </button>
              </div>
            </div>

            <!-- ═══ 4. Multi-Select with Add (Custom Country) ═══ -->
            <div class="mb-4">
              <abp-smart-select
                formControlName="customList"
                label="Custom Country List (Add allowed)"
                [options]="countryOptions"
                [isLoading]="isLoading"
                [multiSelect]="true"
                [allowAdd]="true"
                (onAddNewItem)="handleAddCustomCountry($event)"
                [placeholder]="'Search or add a custom entry...'"
              ></abp-smart-select>
            </div>

          </form>

          <!-- ═══ Debug / Output Panel ═══ -->
          <div class="mt-4">
            <div class="row">
              <div class="col-md-6">
                <div class="card bg-light">
                  <div class="card-body">
                    <h6 class="card-subtitle mb-2 text-muted">
                      <i class="fa fa-code me-1"></i> Form Value
                    </h6>
                    <pre class="mb-0" style="font-size: 0.8rem; max-height: 200px; overflow: auto;">{{ form.value | json }}</pre>
                  </div>
                </div>
              </div>
              <div class="col-md-6">
                <div class="card bg-light">
                  <div class="card-body">
                    <h6 class="card-subtitle mb-2 text-muted">
                      <i class="fa fa-info-circle me-1"></i> Stats
                    </h6>
                    <ul class="list-unstyled mb-0">
                      <li><strong>Total options loaded:</strong> {{ countryOptions().length }}</li>
                      <li><strong>Active region:</strong> {{ activeRegion() || 'All' }}</li>
                      <li><strong>Loading:</strong> {{ isLoading() }}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ═══ Submit Button ═══ -->
          <div class="mt-4 d-flex gap-2">
            <button class="btn btn-primary" type="button" (click)="save()">
              <i class="fa fa-save me-1"></i> Save Selection
            </button>
            <button class="btn btn-outline-secondary" type="button" (click)="resetForm()">
              <i class="fa fa-refresh me-1"></i> Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
    styles: [
        `
      .card-header small {
        font-size: 0.78rem;
      }
      pre {
        white-space: pre-wrap;
        word-break: break-all;
      }
    `,
    ],
})
export class CountrySelectorComponent implements OnInit {
    private countryService = inject(CountryService);
    private fb = inject(FormBuilder);

    // ── State ─────────────────────────────────────────────────────────────
    countryOptions = signal<SelectOption[]>([]);
    isLoading = signal(false);
    activeRegion = signal<string | null>(null);

    regions = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

    form = this.fb.group({
        visitedCountries: [[] as SelectOption[]],
        nationality: [null as SelectOption | null],
        customList: [[] as SelectOption[]],
    });

    // ── Lifecycle ─────────────────────────────────────────────────────────
    ngOnInit(): void {
        this.loadAllCountries();
    }

    // ── GET: Fetch all countries from RestCountries API ───────────────────
    loadAllCountries(): void {
        this.isLoading.set(true);
        this.activeRegion.set(null);

        this.countryService
            .getAll()
            .pipe(finalize(() => this.isLoading.set(false)))
            .subscribe(options => {
                this.countryOptions.set(options);
            });
    }

    // ── GET: Server-side search by name ───────────────────────────────────
    onRemoteSearch(term: string): void {
        this.isLoading.set(true);

        this.countryService
            .searchByName(term)
            .pipe(finalize(() => this.isLoading.set(false)))
            .subscribe(options => {
                this.countryOptions.set(options);
            });
    }

    // ── GET: Filter by region ─────────────────────────────────────────────
    filterByRegion(region: string): void {
        this.isLoading.set(true);
        this.activeRegion.set(region);

        this.countryService
            .getByRegion(region)
            .pipe(finalize(() => this.isLoading.set(false)))
            .subscribe(options => {
                this.countryOptions.set(options);
            });
    }

    // ── Add Custom Country (simulated POST — no real write endpoint) ──────
    handleAddCustomCountry(name: string): void {
        // RestCountries is read-only, so we simulate the "add" locally
        const customOption: SelectOption = {
            label: name,
            value: `CUSTOM-${name.toUpperCase().replace(/\s+/g, '-')}`,
        };

        // Add to options so it becomes selectable
        this.countryOptions.update(opts => [...opts, customOption]);

        console.log(
            `%c[CountrySelector] Custom country added locally: "${name}"`,
            'color: #009ef7; font-weight: bold;'
        );
    }

    // ── Save ──────────────────────────────────────────────────────────────
    save(): void {
        const formValue = this.form.value;

        const payload = {
            visitedCountryCodes: (formValue.visitedCountries || []).map(
                (opt: SelectOption) => opt.value
            ),
            nationalityCode: formValue.nationality?.value ?? null,
            customEntries: (formValue.customList || []).map(
                (opt: SelectOption) => ({ label: opt.label, code: opt.value })
            ),
        };

        console.log(
            '%c[CountrySelector] Payload ready for ABP backend:',
            'color: #50cd89; font-weight: bold;',
            payload
        );

        // In a real ABP app you would call:
        // this.yourAppService.saveCountryPreferences(payload).subscribe(...)
        alert('Check browser console for the payload. Ready to POST to your ABP WebGateway!');
    }

    // ── Reset ─────────────────────────────────────────────────────────────
    resetForm(): void {
        this.form.reset({
            visitedCountries: [],
            nationality: null,
            customList: [],
        });
        this.loadAllCountries();
    }
}
