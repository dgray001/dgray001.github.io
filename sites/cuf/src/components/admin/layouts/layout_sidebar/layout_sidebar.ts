import { DwgElement } from '@core/components/dwg_element';
import { getCookie } from '@core/scripts/cookies';
import { visibleSections } from '../../admin_sections';
import { createFocusedSection } from '../../section_view';

import html from './layout_sidebar.html';

import './layout_sidebar.scss';
import '@core/components/migrations/migrations';

const MIGRATIONS_KEY = 'migrations';

export class CufLayoutSidebar extends DwgElement {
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
      this.addMenuButton(info.key, info.title, info.available);
    }
    if (role === 'admin') {
      this.addMenuButton(MIGRATIONS_KEY, 'Database Migrations', true);
    }
    const first = sections.find((info) => info.available);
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
    this.pane.replaceChildren(
      key === MIGRATIONS_KEY ? document.createElement('dwg-migrations') : createFocusedSection(key)
    );
  }
}

customElements.define('cuf-layout-sidebar', CufLayoutSidebar);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-layout-sidebar': CufLayoutSidebar;
  }
}
