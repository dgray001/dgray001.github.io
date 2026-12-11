import { DwgElement } from '@core/components/dwg_element';
import { CufSidebar } from '../sidebar/sidebar';
import { getPage, getUrlParam, internalHref } from '@core/scripts/url';
import { scrollToElement, trim, until } from '@core/scripts/util';
import { pageToName } from '../../common/util';
import { setSafeHtml } from '@core/scripts/sanitize';
import { JsonData, JsonDataContent, fetchContent } from '@core/data/data_control';

import html from './secondary_page.html';

import './secondary_page.scss';
import '../header/header';
import '../sidebar/sidebar';
import '@core/components/profile_info/profile_info';
import '../../common/footer/footer';
import '../../common/faith_fact_category_list/faith_fact_category_list';
import '../../common/laywitness_list/laywitness_list';
import '../../common/form/forms/contact_form/contact_form';
import '../../common/form/forms/donate_form/donate_form';
import '../../common/form/forms/login_form/login_form';
import '../../common/form/forms/activate_account_form/activate_account_form';
import '../../common/form/forms/reset_password_form/reset_password_form';
import '../../common/form/forms/change_password_form/change_password_form';
import '@core/components/profile_button/profile_button';
import '../../common/chapters_list/chapters_list';
import '@core/components/links_list/links_list';
import '@core/components/page_content/page_content';

export class CufSecondaryPage extends DwgElement {
  private page_title!: HTMLHeadingElement;
  private actual_content!: HTMLDivElement;
  private sidebar!: CufSidebar;

  private page = '';

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('header', 'page_title', 'actual_content', 'sidebar', 'footer');
  }

  protected override async parsedCallback(): Promise<void> {
    this.page = trim(getPage(), '/');
    this.sidebar.removePanel(this.page);
    await this.setTitle(pageToName(this.page));
    const hash = getUrlParam('h');
    if (hash) {
      const scrollToHash = () => {
        let scroll_el: HTMLElement | null = null;
        until(
          () => {
            scroll_el = this.querySelector<HTMLElement>(`#${CSS.escape(hash)}`);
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
      };
      this.pageContentRendered().then(() =>
        until(() => this.sidebar.scrollHeight > 0, 40, 200).then(
          scrollToHash.bind(this),
          scrollToHash.bind(this)
        )
      );
    }
    if (['position_papers', 'news', 'jobs_available'].includes(this.page)) {
      const json_data = await fetchContent<JsonData<JsonDataContent>>(this.page);
      const contents: JsonDataContent[] = [];
      if (json_data.subheader) {
        contents.push(json_data.subheader);
      }
      contents.push(...json_data.content);
      if (contents.length === 0 && !!json_data.content_empty) {
        contents.push(json_data.content_empty);
      }
      let first = true;
      for (const content of contents) {
        if (!first) {
          const hr = document.createElement('hr');
          hr.classList.add('data-divider');
          this.actual_content.appendChild(hr);
        }
        first = false;
        const section = document.createElement('div');
        const section_content = document.createElement('div');
        section.classList.add('section');
        if (content.title) {
          const subtitle = document.createElement('h3');
          subtitle.classList.add('section-subtitle');
          if (content.titlelink) {
            setSafeHtml(subtitle, `<i><a href="${content.titlelink}">${content.title}</a></i>`);
          } else {
            setSafeHtml(subtitle, `<i>${content.title}</i>`);
          }
          section.appendChild(subtitle);
        } else {
          section_content.classList.add('no-title');
        }
        if (content.description) {
          section_content.classList.add('section-content');
          const section_p = document.createElement('p');
          setSafeHtml(section_p, content.description);
          section_content.appendChild(section_p);
          section.appendChild(section_content);
        }
        this.actual_content.appendChild(section);
      }
    }
  }

  private pageContentRendered(): Promise<void> {
    const content = this.querySelector('dwg-page-content');
    if (!content || content.classList.contains('rendered')) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      content.addEventListener('page-content-rendered', () => resolve(), { once: true });
    });
  }

  private async setTitle(title: string) {
    this.page_title.innerText = title;
    document.title = `${title.replace('CUF', '')} | CUF`;
    const response = await fetch(internalHref(`secondary_page_html/${this.page}.html`), {
      method: 'GET',
      headers: {
        'Content-Type': 'text/html; charset=UTF-8',
      },
    });
    this.actual_content.innerHTML += await response.text();
  }
}

customElements.define('cuf-secondary-page', CufSecondaryPage);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-secondary-page': CufSecondaryPage;
  }
}
