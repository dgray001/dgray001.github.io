import { DwgElement } from '@core/components/dwg_element';
import { loggedInSync } from '@core/scripts/session';
import { internalHref } from '@core/scripts/url';
import { titleText, missionText } from '../util';
import { HeaderAction, currentDesign } from '../../../designs/designs';

import html from './header.html';

import '../navigation_pane/navigation_pane';
import '../account_menu/account_menu';
import './header.scss';

const search_icon =
  '<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="8.5" cy="8.5" r="6" stroke="currentColor" stroke-width="2"/><line x1="13" y1="13" x2="18" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

export class SjfHeader extends DwgElement {
  private logo_link!: HTMLAnchorElement;
  private logo!: HTMLImageElement;
  private name_el!: HTMLAnchorElement;
  private mission_el!: HTMLDivElement;
  private actions!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('logo_link', 'logo');
    this.configureElement('name_el', 'name');
    this.configureElement('mission_el', 'mission');
    this.configureElement('actions');
  }

  protected override parsedCallback(): void {
    // src is set here rather than in the markup so the path respects BASE_PATH
    this.logo.src = internalHref('images/logo.png');
    this.logo_link.href = internalHref('');
    this.name_el.innerText = titleText();
    this.name_el.href = internalHref('');
    this.mission_el.innerText = currentDesign().tagline ?? missionText();
    const signed_in = loggedInSync();
    const compact = this.hasAttribute('compact');
    const actions = currentDesign().actions.filter(
      (action) =>
        (!signed_in || (action !== 'login' && action !== 'register')) &&
        !(compact && action === 'search')
    );
    this.actions.append(...actions.map((action) => this.actionEl(action)));
    if (signed_in) {
      this.actions.append(document.createElement('sjf-account-menu'));
    }
  }

  private actionEl(action: HeaderAction): HTMLElement {
    if (action === 'search') {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.setAttribute('aria-label', 'Search');
      toggle.innerHTML = search_icon;
      toggle.addEventListener('click', () => this.classList.toggle('search-open'));
      return toggle;
    }
    const link = document.createElement('a');
    link.classList.add(action);
    link.href = internalHref(action);
    link.textContent = { login: 'Log In', register: 'Register', donate: 'Donate' }[action];
    return link;
  }
}

customElements.define('sjf-header', SjfHeader);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-header': SjfHeader;
  }
}
