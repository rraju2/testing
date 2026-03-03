/**
 * Mock @proxy/categories — simulates an ABP-generated proxy service.
 * Returns hardcoded data so the category-management component can also run.
 */
import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';

export interface CategoryLookupDto {
    id: string;
    displayName: string;
}

export interface CategoryDto {
    id: string;
    name: string;
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
    private categories: CategoryLookupDto[] = [
        { id: 'c1', displayName: 'Electronics' },
        { id: 'c2', displayName: 'Clothing' },
        { id: 'c3', displayName: 'Books' },
        { id: 'c4', displayName: 'Food & Beverages' },
        { id: 'c5', displayName: 'Home & Garden' },
    ];

    getLookup(): Observable<{ items: CategoryLookupDto[] }> {
        return of({ items: [...this.categories] }).pipe(delay(500));
    }

    getList(params: {
        filter?: string;
        maxResultCount?: number;
    }): Observable<{ items: CategoryLookupDto[] }> {
        const filtered = this.categories.filter(c =>
            c.displayName.toLowerCase().includes((params.filter || '').toLowerCase())
        );
        return of({ items: filtered }).pipe(delay(300));
    }

    create(input: { name: string }): Observable<CategoryDto> {
        const newCat: CategoryDto = {
            id: `c${Date.now()}`,
            name: input.name,
        };
        this.categories.push({ id: newCat.id, displayName: newCat.name });
        return of(newCat).pipe(delay(400));
    }
}
