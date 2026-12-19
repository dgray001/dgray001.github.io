import { DwgElement } from '@core/components/dwg_element';
import { getCookie } from '@core/scripts/cookies';
import { hasPermission } from '@core/scripts/session';
import { getPage, internalHref } from '@core/scripts/url';

import html from './account_menu.html';

import './account_menu.scss';

export class SjfAccountMenu extends DwgElement {
  private toggle!: HTMLButtonElement;
  private email!: HTMLDivElement;
  private link_profile!: HTMLAnchorElement;
  private link_admin!: HTMLAnchorElement;
  private link_logout!: HTMLAnchorElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('toggle', 'email', 'link_profile', 'link_admin', 'link_logout');
  }

  protected override parsedCallback(): void {
    this.toggle.textContent = 'My Account ▾';
    this.email.textContent = getCookie('email');
    this.link_profile.href = internalHref('profile');
    this.link_admin.href = internalHref('admin');
    this.link_logout.href = internalHref(
      `server/logout.php?hard_redirect=${encodeURIComponent(getPage())}`
    );
    this.classList.toggle('can-admin', hasPermission(getCookie('role'), 'viewAdminDashboard'));
    this.toggle.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      this.classList.toggle('open');
    });
    document.addEventListener('click', () => this.classList.remove('open'));
  }
}

customElements.define('sjf-account-menu', SjfAccountMenu);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-account-menu': SjfAccountMenu;
  }
}
