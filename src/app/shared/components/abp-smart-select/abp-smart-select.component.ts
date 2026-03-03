import {
    Component,
    Input,
    Output,
    EventEmitter,
    ElementRef,
    HostListener,
    signal,
    computed,
    effect,
    forwardRef,
    viewChild,
    inject,
} from '@angular/core';
import {
    ControlValueAccessor,
    NG_VALUE_ACCESSOR,
    FormsModule,
} from '@angular/forms';
import { LocalizationService } from '@abp/ng.core';
import { LocalizationModule } from '@abp/ng.core';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

export interface SelectOption {
    label: string;
    value: any;
}

@Component({
    selector: 'abp-smart-select',
    standalone: true,
    imports: [FormsModule, LocalizationModule],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => AbpSmartSelectComponent),
            multi: true,
        },
    ],
    templateUrl: './abp-smart-select.component.html',
    styleUrls: ['./abp-smart-select.component.scss'],
})
export class AbpSmartSelectComponent implements ControlValueAccessor {
    private localizationService = inject(LocalizationService);
    private listElement = viewChild<ElementRef>('optionList');
    private searchSubject = new Subject<string>();

    // ── Configuration Inputs ──────────────────────────────────────────────
    @Input() options = signal<SelectOption[]>([]);
    @Input() multiSelect = false;
    @Input() allowAdd = true;
    @Input() isLoading = signal(false);
    @Input() label = '';
    @Input() placeholder = '::Select';
    @Input() allowLetters = true;
    @Input() allowNumbers = true;
    @Input() allowSpecial = false;

    // ── State Signals ─────────────────────────────────────────────────────
    searchTerm = signal('');
    debouncedSearch = signal('');
    isOpen = signal(false);
    selectedValues = signal<SelectOption[]>([]);
    focusedIndex = signal(0);
    errorMessage = signal('');

    // ── Outputs ───────────────────────────────────────────────────────────
    @Output() onAddNewItem = new EventEmitter<string>();
    @Output() remoteSearch = new EventEmitter<string>();

    // ── Computed ──────────────────────────────────────────────────────────
    filteredOptions = computed(() => {
        const term = this.debouncedSearch().toLowerCase();
        return this.options()
            .filter(o => o.label.toLowerCase().includes(term))
            .sort((a, b) => a.label.localeCompare(b.label));
    });

    constructor() {
        // Debounce the search input so we don't recalculate on every keystroke
        this.searchSubject
            .pipe(debounceTime(300), distinctUntilChanged())
            .subscribe(val => this.debouncedSearch.set(val));

        // Auto-scroll the focused option into view during keyboard navigation
        effect(() => {
            const index = this.focusedIndex();
            const list = this.listElement()?.nativeElement;
            if (list?.children[index]) {
                list.children[index].scrollIntoView({ block: 'nearest' });
            }
        });
    }

    // ── Validation ────────────────────────────────────────────────────────
    validateInput(val: string): boolean {
        let charSet = '';
        if (this.allowLetters) charSet += 'a-zA-Z';
        if (this.allowNumbers) charSet += '0-9';
        if (this.allowSpecial) charSet += '!@#$%^&*()';

        // Strict: allowed chars + only single spaces between words
        const regex = new RegExp(`^[${charSet}]+( [${charSet}]+)*$`);

        if (!regex.test(val)) {
            this.errorMessage.set(
                this.localizationService.instant('::InvalidFormatMessage')
            );
            return false;
        }
        this.errorMessage.set('');
        return true;
    }

    // ── Search Handling ───────────────────────────────────────────────────
    onSearchChange(val: string) {
        this.searchTerm.set(val);
        this.searchSubject.next(val);
        this.focusedIndex.set(0);

        // Emit for remote / server-side filtering when 3+ chars typed
        if (val.length >= 3) {
            this.remoteSearch.emit(val);
        }
    }

    // ── Add Item ──────────────────────────────────────────────────────────
    addItem() {
        const val = this.searchTerm().trim();

        // Client-side validation
        if (!this.validateInput(val)) return;

        // Local duplicate check
        const exists = this.options().find(
            o => o.label.toLowerCase() === val.toLowerCase()
        );
        if (exists) {
            this.errorMessage.set(
                this.localizationService.instant('::AlreadyExists')
            );
            return;
        }

        // Emit to parent so it can POST via ABP proxy / WebGateway
        this.onAddNewItem.emit(val);
        this.searchTerm.set('');
    }

    // ── Selection ─────────────────────────────────────────────────────────
    selectOption(opt: SelectOption) {
        if (this.multiSelect) {
            const current = this.selectedValues();
            const exists = current.find(v => v.value === opt.value);
            this.selectedValues.set(
                exists
                    ? current.filter(v => v.value !== opt.value)
                    : [...current, opt]
            );
        } else {
            this.selectedValues.set([opt]);
            this.isOpen.set(false);
        }
        this.onChange(
            this.multiSelect ? this.selectedValues() : this.selectedValues()[0]
        );
        this.onTouched();
    }

    removeChip(opt: SelectOption, event: Event) {
        event.stopPropagation();
        this.selectOption(opt);
    }

    // ── Keyboard Navigation ───────────────────────────────────────────────
    @HostListener('keydown', ['$event'])
    handleKeys(e: KeyboardEvent) {
        if (!this.isOpen()) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this.focusedIndex.update(i =>
                    Math.min(i + 1, this.filteredOptions().length - 1)
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.focusedIndex.update(i => Math.max(i - 1, 0));
                break;
            case 'Enter':
                e.preventDefault();
                const opt = this.filteredOptions()[this.focusedIndex()];
                opt ? this.selectOption(opt) : this.addItem();
                break;
            case 'Escape':
                this.isOpen.set(false);
                break;
        }
    }

    // ── ControlValueAccessor ──────────────────────────────────────────────
    onChange: (value: any) => void = () => { };
    onTouched: () => void = () => { };

    writeValue(v: any): void {
        if (v) {
            this.selectedValues.set(Array.isArray(v) ? v : [v]);
        } else {
            this.selectedValues.set([]);
        }
    }

    registerOnChange(fn: any): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    setDisabledState?(isDisabled: boolean): void {
        // Optionally disable the trigger when the form control is disabled
    }
}
