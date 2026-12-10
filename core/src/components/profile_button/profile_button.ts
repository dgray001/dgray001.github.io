import { clientCookies } from '@core/scripts/cookies';
import { hasPermission, loggedIn } from '@core/scripts/session';
import { DwgElement } from '@core/components/dwg_element';
import { internalHref } from '@core/scripts/url';

import html from './profile_button.html';

import './profile_button.scss';

export class DwgProfileButton extends DwgElement {
  private profile_picture_wrapper!: HTMLDivElement;
  private info_wrapper!: HTMLDivElement;
  private link_wrapper!: HTMLDivElement;

  private dropdown_open = false;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('profile_picture_wrapper', 'info_wrapper', 'link_wrapper');
  }

  protected override async parsedCallback(): Promise<void> {
    const logged_in = await loggedIn();
    this.classList.toggle('logged-in', logged_in);
    if (logged_in) {
      const cookies = clientCookies();
      this.addInfoRow('header', 'Logged In');
      this.addInfoRow('email', cookies.get('email') ?? 'none');
      this.addInfoRow('role', `- ${cookies.get('role') ?? 'unknown'} -`);
      if (hasPermission(cookies.get('role') ?? '', 'viewAdminDashboard')) {
        this.addLinkRow('admin-dashboard', 'admin_dashboard', 'Admin');
      }
      this.addLinkRow('profile', 'profile', 'Profile');
      this.addLinkRow(
        'logout',
        `server/logout.php?hard_redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`,
        'Logout'
      );
    } else {
      this.addLinkRow('login', 'login', 'Member Login');
    }
    this.profile_picture_wrapper.addEventListener('click', () => {
      this.dropdown_open = !this.dropdown_open;
      this.classList.toggle('dropdown-open', this.dropdown_open);
    });
  }

  private addInfoRow(cls: string, text: string): void {
    const info = document.createElement('div');
    info.classList.add('info');
    info.classList.add(cls);
    info.innerText = text;
    this.info_wrapper.appendChild(info);
  }

  private addLinkRow(cls: string, route: string, text: string): void {
    const link = document.createElement('a');
    link.classList.add('link');
    link.classList.add(cls);
    link.href = internalHref(route);
    const txt = document.createElement('span');
    txt.innerText = text;
    link.appendChild(txt);
    this.link_wrapper.appendChild(link);
  }
}

customElements.define('dwg-profile-button', DwgProfileButton);

declare global {
  interface HTMLElementTagNameMap {
    'dwg-profile-button': DwgProfileButton;
  }
}
