import { Component, OnInit, signal, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import { CategoryService } from '@proxy/categories'; // ABP Generated Proxy
import { ConfirmationService, Confirmation } from '@abp/ng.theme.shared';
import { ToasterService } from '@abp/ng.theme.shared';
import { LocalizationModule } from '@abp/ng.core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, catchError, tap } from 'rxjs';
import { throwError } from 'rxjs';

import {
    AbpSmartSelectComponent,
    SelectOption,
} from '../../shared/components/abp-smart-select/abp-smart-select.component';

@Component({
    selector: 'app-category-management',
    standalone: true,
    imports: [ReactiveFormsModule, LocalizationModule, AbpSmartSelectComponent, JsonPipe],
    template: `
    <div class="card">
      <div class="card-header">
        <h3 class="card-title">{{ '::CategoryManagement' | abpLocalization }}</h3>
      </div>
      <div class="card-body">
        <form [formGroup]="form">

          <!-- Multi-Select with Add -->
          <abp-smart-select
            formControlName="categoryIds"
            [label]="'::Categories'"
            [options]="categoryOptions"
            [isLoading]="isLoading"
            [multiSelect]="true"
            [allowAdd]="true"
            (onAddNewItem)="confirmAndAdd($event)"
            (remoteSearch)="onRemoteSearch($event)"
            [placeholder]="isLoading() ? '::Loading' : '::SelectCategory'"
          ></abp-smart-select>

          <!-- Single-Select (no Add) -->
          <abp-smart-select
            formControlName="primaryCategoryId"
            [label]="'::PrimaryCategory'"
            [options]="categoryOptions"
            [isLoading]="isLoading"
            [multiSelect]="false"
            [allowAdd]="false"
            [placeholder]="'::SelectOne'"
            class="mt-3"
          ></abp-smart-select>

        </form>

        <!-- Debug Output -->
        <div class="mt-4 p-3 bg-light rounded">
          <strong>Form Value (Debug):</strong>
          <pre>{{ form.value | json }}</pre>
        </div>
      </div>
    </div>
  `,
})
export class CategoryManagementComponent implements OnInit {
    private categoryService = inject(CategoryService);
    private confirmation = inject(ConfirmationService);
    private toaster = inject(ToasterService);
    private fb = inject(FormBuilder);

    // ── State ─────────────────────────────────────────────────────────────
    categoryOptions = signal<SelectOption[]>([]);
    isLoading = signal(false);

    form = this.fb.group({
        categoryIds: [[] as SelectOption[]],
        primaryCategoryId: [null as SelectOption | null],
    });

    // ── Lifecycle ─────────────────────────────────────────────────────────
    ngOnInit(): void {
        this.fetchCategories();
    }

    // ── GET: Fetch category lookups via WebGateway ────────────────────────
    fetchCategories(): void {
        this.isLoading.set(true);

        this.categoryService
            .getLookup() // ABP proxy calls WebGateway → Category microservice
            .pipe(finalize(() => this.isLoading.set(false)))
            .subscribe(result => {
                const options: SelectOption[] = result.items.map(item => ({
                    label: item.displayName,
                    value: item.id,
                }));
                this.categoryOptions.set(options);
            });
    }

    // ── Remote Search (server-side filtering for large datasets) ──────────
    onRemoteSearch(term: string): void {
        this.isLoading.set(true);

        this.categoryService
            .getList({ filter: term, maxResultCount: 50 })
            .pipe(finalize(() => this.isLoading.set(false)))
            .subscribe(result => {
                const options: SelectOption[] = result.items.map(item => ({
                    label: (item as any).name || (item as any).displayName,
                    value: item.id,
                }));
                this.categoryOptions.set(options);
            });
    }

    // ── POST: Confirmation → Create → Update List ────────────────────────
    confirmAndAdd(name: string): void {
        this.confirmation
            .warn(
                '::CreateNewItemConfirmationMessage', // Message localization key
                '::AreYouSure', // Title localization key
                { messageLocalizationParams: [name] }
            )
            .subscribe((status: Confirmation.Status) => {
                if (status === Confirmation.Status.confirm) {
                    this.executeCreate(name);
                }
            });
    }

    private executeCreate(name: string): void {
        this.isLoading.set(true);

        this.categoryService
            .create({ name } as any)
            .pipe(
                tap(() => this.toaster.success('::SuccessfullyCreated')),
                catchError((err: HttpErrorResponse) => {
                    // ABP returns structured errors in err.error.error.message
                    const serverMessage =
                        err.error?.error?.message || '::DefaultErrorMessage';
                    this.toaster.error(serverMessage);
                    this.isLoading.set(false);
                    return throwError(() => err);
                }),
                finalize(() => this.isLoading.set(false))
            )
            .subscribe(newCategory => {
                // Add the newly created item to the local options signal
                const newOption: SelectOption = {
                    label: (newCategory as any).name,
                    value: (newCategory as any).id,
                };
                this.categoryOptions.update(opts => [...opts, newOption]);
            });
    }

    // ── Save the entire form to backend ───────────────────────────────────
    save(): void {
        const formValue = this.form.value;

        const dto = {
            categoryIds: (formValue.categoryIds || []).map(
                (opt: SelectOption) => opt.value
            ),
            primaryCategoryId: formValue.primaryCategoryId?.value ?? null,
        };

        console.log('Payload to send to ABP backend:', dto);
        // this.productService.create(dto).subscribe(() => {
        //   this.toaster.success('::SuccessfullySaved');
        // });
    }
}
