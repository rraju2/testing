import { Component, signal } from '@angular/core';
import { CountrySelectorComponent } from './pages/country-selector/country-selector.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [CountrySelectorComponent],
    template: `
    <nav class="navbar navbar-dark bg-dark mb-0">
      <div class="container">
        <span class="navbar-brand mb-0 h1">
          <i class="fa fa-layer-group me-2"></i>
          ABP Smart Select — Demo
        </span>
        <span class="text-white-50 small">External Countries API</span>
      </div>
    </nav>

    <app-country-selector></app-country-selector>
  `,
})
export class AppComponent { }
