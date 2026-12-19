import { getPage, internalHref } from '@core/scripts/url';
import { trim } from '@core/scripts/util';
import { DwgElement } from '@core/components/dwg_element';
import { navLabel, pageToName } from '../util';
import { NavGroup, NavItem, NavLink, currentDesign } from '../../../designs/designs';

import html from './navigation_pane.html';

import './navigation_pane.scss';

export class SjfNavigationPane extends DwgElement {
  private button_wrapper!: HTMLDivElement;
  private hamburger!: HTMLButtonElement;
  private background_grayed!: HTMLDivElement;
  private hamburger_button_wrapper!: HTMLDivElement;

  private use_hamburger = false;
  private sidebar_open = false;
  private last_clicked = 0;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'button_wrapper',
      'hamburger',
      'background_grayed',
      'hamburger_button_wrapper'
    );
  }

  protected override parsedCallback(): void {
    const links: NavItem[] = [
      ...(JSON.parse(this.getAttribute('links') ?? 'null') ?? currentDesign().nav),
    ];
    this.use_hamburger = document.body.classList.contains('mobile');
    if (this.use_hamburger && !links.includes('login')) {
      links.push('login');
    }
    if (this.use_hamburger) {
      this.hamburger.addEventListener('click', () => {
        if (Date.now() - this.last_clicked < 200) {
          return;
        }
        this.last_clicked = Date.now();
        this.setSidebarOpen(!this.sidebar_open);
      });
      this.background_grayed.addEventListener('click', () => {
        this.setSidebarOpen(false);
      });
    } else {
      this.button_wrapper.replaceChildren();
    }
    const curr_path = trim(getPage(), '/');
    for (const link of links) {
      if (typeof link === 'string') {
        this.createButton(link, curr_path);
      } else {
        this.createGroup(link, curr_path);
      }
    }
  }

  private setSidebarOpen(sidebar_open: boolean) {
    this.sidebar_open = sidebar_open;
    this.classList.toggle('sidebar-open', this.sidebar_open);
    if (this.sidebar_open) {
      document.body.style.setProperty('overflow', 'hidden');
    } else {
      document.body.style.removeProperty('overflow');
    }
  }

  private createGroup(group: NavGroup, curr_path: string): void {
    const parent = this.use_hamburger ? this.hamburger_button_wrapper : this.button_wrapper;
    const wrapper = document.createElement('div');
    wrapper.classList.add('dropdown');
    wrapper.classList.toggle(
      'contains-current',
      group.links.some((l) => (typeof l === 'string' ? l : l.path.split('#')[0]) === curr_path)
    );
    const label = document.createElement('div');
    label.classList.add('button', 'group-label');
    label.setAttribute('tabindex', '2');
    const label_text = document.createElement('span');
    label_text.classList.add('label');
    label_text.textContent = `${group.label} ▾`;
    label.appendChild(label_text);
    const menu = document.createElement('div');
    menu.classList.add('dropdown-menu');
    wrapper.append(label, menu);
    parent.appendChild(wrapper);
    for (const link of group.links) {
      this.createButton(link, curr_path, menu);
    }
  }

  private createButton(
    nav_link: NavLink,
    curr_path: string,
    append_parent: HTMLElement = this.use_hamburger
      ? this.hamburger_button_wrapper
      : this.button_wrapper
  ): HTMLElement {
    const link = typeof nav_link === 'string' ? nav_link : nav_link.path;
    const path = link === 'home' ? '' : link.split('#')[0];
    const in_menu = append_parent.classList.contains('dropdown-menu');
    const [label, sublabel] =
      typeof nav_link !== 'string'
        ? [nav_link.label, '']
        : in_menu
          ? [pageToName(link), '']
          : navLabel(link);
    const link_el = path !== curr_path || link.includes('#');
    const button = link_el ? document.createElement('a') : document.createElement('div');
    if (link_el) {
      (button as HTMLAnchorElement).href = internalHref(link === 'home' ? '' : link);
      button.draggable = false;
    } else {
      button.classList.add('a');
    }
    button.classList.add('button');
    button.classList.toggle('donate', link === 'donate');
    button.setAttribute('tabindex', this.use_hamburger ? '-1' : '2');
    const label_wrapper = document.createElement('span');
    label_wrapper.textContent = label;
    label_wrapper.classList.add('label');
    button.appendChild(label_wrapper);
    if (sublabel) {
      const sublabel_wrapper = document.createElement('span');
      sublabel_wrapper.textContent = sublabel;
      sublabel_wrapper.classList.add('sublabel');
      button.appendChild(sublabel_wrapper);
    }
    append_parent.appendChild(button);
    if (path === curr_path && !link.includes('#')) {
      button.classList.add('current-el');
    }
    if (!link_el) {
      button.setAttribute('disabled', 'true');
      (button as HTMLDivElement).addEventListener('click', (e: MouseEvent) => {
        e.preventDefault();
      });
    }
    return button;
  }
}

customElements.define('sjf-navigation-pane', SjfNavigationPane);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-navigation-pane': SjfNavigationPane;
  }
}
