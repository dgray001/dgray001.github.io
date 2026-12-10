import { DwgElement } from '@core/components/dwg_element';

import html from './search_input.html';

import './search_input.scss';

export class DwgSearchInput extends DwgElement {
  private query!: HTMLInputElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElement('query');
  }

  protected override parsedCallback(): void {
    this.query.placeholder = this.getAttribute('placeholder') ?? 'Search';
    this.query.addEventListener('input', () => {
      this.dispatchEvent(
        new CustomEvent<string>('search-changed', {
          detail: this.query.value.trim().toLowerCase(),
        })
      );
    });
  }

  clear(): void {
    this.query.value = '';
  }
}

customElements.define('dwg-search-input', DwgSearchInput);

declare global {
  interface HTMLElementTagNameMap {
    'dwg-search-input': DwgSearchInput;
  }
}
