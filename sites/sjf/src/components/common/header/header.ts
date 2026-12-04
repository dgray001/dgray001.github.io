import { DwgElement } from '@core/components/dwg_element';
import { internalHref } from '@core/scripts/url';
import { titleText, missionText } from '../util';

import html from './header.html';

import '../navigation_pane/navigation_pane';
import './header.scss';

export class SjfHeader extends DwgElement {
  private logo_link!: HTMLAnchorElement;
  private logo!: HTMLImageElement;
  private name_el!: HTMLAnchorElement;
  private mission_el!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('logo_link', 'logo');
    this.configureElement('name_el', 'name');
    this.configureElement('mission_el', 'mission');
  }

  protected override parsedCallback(): void {
    // src is set here rather than in the markup so the path respects BASE_PATH
    this.logo.src = internalHref('images/logo.png');
    this.logo_link.href = internalHref('');
    this.name_el.innerText = titleText();
    this.name_el.href = internalHref('');
    this.mission_el.innerText = missionText();
  }
}

customElements.define('sjf-header', SjfHeader);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-header': SjfHeader;
  }
}
