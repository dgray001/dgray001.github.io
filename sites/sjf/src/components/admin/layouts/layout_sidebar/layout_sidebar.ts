import { DwgElement } from '@core/components/dwg_element';
import { getCookie } from '@core/scripts/cookies';
import { adminSections, visibleSections } from '../../admin_sections';

import html from './layout_sidebar.html';

import './layout_sidebar.scss';
import '@core/components/migrations/migrations';
import '../../user_management/user_management';
import '../../changelog/changelog';
import '../../resources/resources';
import '../../page_content/page_content';

const MIGRATIONS_KEY = 'migrations';

export class SjfLayoutSidebar extends DwgElement {
  private menu!: HTMLDivElement;
  private pane!: HTMLDivElement;

  private menu_buttons = new Map<string, HTMLButtonElement>();

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('menu', 'pane');
  }

  protected override parsedCallback(): void {
    const role = getCookie('role');
    const sections = visibleSections(role);
    for (const info of sections) {
      this.addMenuButton(info.key, info.title, true);
    }
    if (role === 'admin') {
      this.addMenuButton(MIGRATIONS_KEY, 'Database Migrations', true);
    }
    const first = sections[0];
    if (first) {
      this.selectSection(first.key);
    }
  }

  private addMenuButton(key: string, title: string, available: boolean): void {
    const button = document.createElement('button');
    button.classList.add('menu-button');
    button.innerText = title;
    button.disabled = !available;
    button.addEventListener('click', () => {
      this.selectSection(key);
    });
    this.menu.appendChild(button);
    this.menu_buttons.set(key, button);
  }

  private selectSection(key: string): void {
    for (const [button_key, button] of this.menu_buttons) {
      button.classList.toggle('current-el', button_key === key);
    }
    const tag = adminSections.find((info) => info.key === key)?.tag;
    this.pane.replaceChildren(document.createElement(tag ?? 'dwg-migrations'));
  }
}

customElements.define('sjf-layout-sidebar', SjfLayoutSidebar);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-layout-sidebar': SjfLayoutSidebar;
  }
}
