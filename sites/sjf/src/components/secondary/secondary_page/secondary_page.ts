import { DwgElement } from '@core/components/dwg_element';
import { getPage, getUrlParam } from '@core/scripts/url';
import { scrollToElement, trim, until } from '@core/scripts/util';
import { pageToName } from '../../common/util';
import { resource_sections } from '@site/config/resources';

import html from './secondary_page.html';

import './secondary_page.scss';
import '../../common/header/header';
import '../../common/footer/footer';
import '../../common/form/forms/login_form/login_form';
import '../../common/form/forms/reset_password_form/reset_password_form';
import '../../common/form/forms/register_form/register_form';
import '../../common/form/forms/contact_form/contact_form';
import '@core/components/page_content/page_content';
import '../../common/resource_list/resource_list';
import '../../common/form/forms/change_password_form/change_password_form';
import '@core/components/profile_info/profile_info';

export class SjfSecondaryPage extends DwgElement {
  private page_kicker!: HTMLDivElement;
  private page_title!: HTMLHeadingElement;
  private actual_content!: HTMLDivElement;

  private page = '';

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('header', 'page_kicker', 'page_title', 'actual_content', 'footer');
  }

  private appendPageContent(): HTMLElement {
    const content = document.createElement('dwg-page-content');
    content.setAttribute('page-key', this.page);
    this.actual_content.appendChild(content);
    return content;
  }

  protected override parsedCallback(): void {
    this.page = trim(getPage(), '/');
    const title = pageToName(this.page);
    this.page_kicker.innerText = title;
    this.page_title.innerText = title;
    document.title = `${title} | SJF`;
    switch (this.page) {
      case 'login':
        this.actual_content.appendChild(document.createElement('sjf-login-form'));
        break;
      case 'contact':
        this.appendPageContent().id = 'contact-policy';
        this.actual_content.appendChild(document.createElement('sjf-contact-form'));
        break;
      case 'register':
        this.actual_content.appendChild(document.createElement('sjf-register-form'));
        break;
      case 'login/reset_password':
        this.actual_content.appendChild(document.createElement('sjf-reset-password-form'));
        break;
      case 'profile':
        this.actual_content.appendChild(document.createElement('dwg-profile-info'));
        this.actual_content.appendChild(document.createElement('sjf-change-password-form'));
        break;
      default:
        this.appendPageContent();
        if (resource_sections.includes(this.page)) {
          const list = document.createElement('sjf-resource-list');
          list.setAttribute('section', this.page);
          list.setAttribute('page', this.page);
          this.actual_content.appendChild(list);
        }
        break;
    }

    const hash = getUrlParam('h');
    if (hash) {
      let scroll_el: HTMLElement | null = null;
      until(
        () => {
          scroll_el = this.querySelector<HTMLElement>(`#${hash}`);
          return !!scroll_el;
        },
        40,
        200
      ).then(() => {
        const el = scroll_el;
        if (!el) {
          return;
        }
        until(() => el.offsetTop > 0, 40, 200).then(() => {
          scrollToElement(el, 2000);
        });
      });
    }
  }
}

customElements.define('sjf-secondary-page', SjfSecondaryPage);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-secondary-page': SjfSecondaryPage;
  }
}
