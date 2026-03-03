import {
    ComponentFixture,
    TestBed,
    fakeAsync,
    tick,
} from '@angular/core/testing';
import { AbpSmartSelectComponent } from './abp-smart-select.component';
import { LocalizationService } from '@abp/ng.core';

describe('AbpSmartSelectComponent', () => {
    let component: AbpSmartSelectComponent;
    let fixture: ComponentFixture<AbpSmartSelectComponent>;
    let localizationServiceSpy: jasmine.SpyObj<LocalizationService>;

    beforeEach(async () => {
        localizationServiceSpy = jasmine.createSpyObj('LocalizationService', [
            'instant',
        ]);
        localizationServiceSpy.instant.and.callFake((key: string) => key);

        await TestBed.configureTestingModule({
            imports: [AbpSmartSelectComponent],
            providers: [
                { provide: LocalizationService, useValue: localizationServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(AbpSmartSelectComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    // ── Creation ──────────────────────────────────────────────────────────
    it('should create the component', () => {
        expect(component).toBeTruthy();
    });

    // ── Debounce ──────────────────────────────────────────────────────────
    it('should debounce search input before updating filteredOptions', fakeAsync(() => {
        component.options.set([
            { label: 'Apple', value: 1 },
            { label: 'Banana', value: 2 },
            { label: 'Apricot', value: 3 },
        ]);

        component.onSearchChange('Ap');
        fixture.detectChanges();
        // Before debounce fires, debouncedSearch should still be empty
        expect(component.debouncedSearch()).toBe('');

        tick(300); // 300ms debounce
        expect(component.debouncedSearch()).toBe('Ap');
        expect(component.filteredOptions().length).toBe(2); // Apple + Apricot
    }));

    // ── Validation: Double Spaces ─────────────────────────────────────────
    it('should fail validation when input has double spaces', () => {
        const invalid = 'Word  Word'; // double space
        const isValid = component.validateInput(invalid);

        expect(isValid).toBeFalse();
        expect(component.errorMessage()).toBe('::InvalidFormatMessage');
    });

    // ── Validation: Single Spaces ─────────────────────────────────────────
    it('should pass validation for single spaces between words', () => {
        const valid = 'Valid Item Name';
        const isValid = component.validateInput(valid);

        expect(isValid).toBeTrue();
        expect(component.errorMessage()).toBe('');
    });

    // ── Validation: Leading/Trailing Spaces ───────────────────────────────
    it('should fail validation for leading or trailing spaces', () => {
        expect(component.validateInput(' Leading')).toBeFalse();
        expect(component.validateInput('Trailing ')).toBeFalse();
    });

    // ── Keyboard: ArrowDown ───────────────────────────────────────────────
    it('should increment focusedIndex on ArrowDown', () => {
        component.isOpen.set(true);
        component.options.set([
            { label: 'A', value: 1 },
            { label: 'B', value: 2 },
            { label: 'C', value: 3 },
        ]);
        // Prime the debounced search so filteredOptions is populated
        component.debouncedSearch.set('');
        fixture.detectChanges();

        const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
        component.handleKeys(event);

        expect(component.focusedIndex()).toBe(1);
    });

    // ── Keyboard: ArrowUp (clamps to 0) ──────────────────────────────────
    it('should not go below 0 on ArrowUp', () => {
        component.isOpen.set(true);
        component.focusedIndex.set(0);

        const event = new KeyboardEvent('keydown', { key: 'ArrowUp' });
        component.handleKeys(event);

        expect(component.focusedIndex()).toBe(0);
    });

    // ── Keyboard: Escape ──────────────────────────────────────────────────
    it('should close dropdown on Escape', () => {
        component.isOpen.set(true);

        const event = new KeyboardEvent('keydown', { key: 'Escape' });
        component.handleKeys(event);

        expect(component.isOpen()).toBeFalse();
    });

    // ── Selection: Single Select ──────────────────────────────────────────
    it('should select a single option and close dropdown', () => {
        component.multiSelect = false;
        component.isOpen.set(true);
        const opt = { label: 'Alpha', value: 'a' };

        component.selectOption(opt);

        expect(component.selectedValues()).toEqual([opt]);
        expect(component.isOpen()).toBeFalse();
    });

    // ── Selection: Multi-select Toggle ────────────────────────────────────
    it('should toggle selection in multi-select mode', () => {
        component.multiSelect = true;
        const opt1 = { label: 'Alpha', value: 'a' };
        const opt2 = { label: 'Beta', value: 'b' };

        component.selectOption(opt1);
        component.selectOption(opt2);
        expect(component.selectedValues().length).toBe(2);

        // Deselect opt1
        component.selectOption(opt1);
        expect(component.selectedValues().length).toBe(1);
        expect(component.selectedValues()[0].value).toBe('b');
    });

    // ── Add Item: Emits Event ─────────────────────────────────────────────
    it('should emit onAddNewItem when addItem is called with valid input', () => {
        spyOn(component.onAddNewItem, 'emit');
        component.searchTerm.set('New Product');
        component.allowAdd = true;
        component.options.set([]);

        component.addItem();

        expect(component.onAddNewItem.emit).toHaveBeenCalledWith('New Product');
        expect(component.searchTerm()).toBe('');
    });

    // ── Add Item: Duplicate Blocked ───────────────────────────────────────
    it('should block add if item already exists locally', () => {
        spyOn(component.onAddNewItem, 'emit');
        component.searchTerm.set('Apple');
        component.options.set([{ label: 'Apple', value: 1 }]);

        component.addItem();

        expect(component.onAddNewItem.emit).not.toHaveBeenCalled();
        expect(component.errorMessage()).toBe('::AlreadyExists');
    });

    // ── CVA: writeValue ───────────────────────────────────────────────────
    it('should set selectedValues from writeValue (array)', () => {
        const vals = [
            { label: 'X', value: 1 },
            { label: 'Y', value: 2 },
        ];
        component.writeValue(vals);

        expect(component.selectedValues().length).toBe(2);
    });

    it('should set selectedValues from writeValue (single object)', () => {
        const val = { label: 'X', value: 1 };
        component.writeValue(val);

        expect(component.selectedValues().length).toBe(1);
    });

    it('should clear selectedValues when writeValue receives null', () => {
        component.selectedValues.set([{ label: 'X', value: 1 }]);
        component.writeValue(null);

        expect(component.selectedValues().length).toBe(0);
    });

    // ── Remote Search Emit ────────────────────────────────────────────────
    it('should emit remoteSearch when search term length >= 3', () => {
        spyOn(component.remoteSearch, 'emit');
        component.onSearchChange('abc');

        expect(component.remoteSearch.emit).toHaveBeenCalledWith('abc');
    });

    it('should NOT emit remoteSearch when search term length < 3', () => {
        spyOn(component.remoteSearch, 'emit');
        component.onSearchChange('ab');

        expect(component.remoteSearch.emit).not.toHaveBeenCalled();
    });
});
