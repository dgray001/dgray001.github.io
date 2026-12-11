import { DwgElement } from '@core/components/dwg_element';
import { DwgSpinner } from '@core/components/spinner/spinner';
import { setSafeHtml } from '@core/scripts/sanitize';
import { internalHref } from '@core/scripts/url';
import { special_section_tags } from '@site/config/page_content';

import html from './page_content.html';

import './page_content.scss';
import '@core/components/spinner/spinner';

export interface PageSection {
  kind: 'html' | 'special';
  level: number;
  anchor: string;
  title: string;
  special_key?: string;
  html?: string;
}

interface PageContentData {
  legacy?: boolean;
  description?: string;
  sections?: PageSection[];
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'section'
  );
}

function uniqueId(base: string, used: Set<string>): string {
  let id = base;
  for (let n = 2; used.has(id); n++) {
    id = `${base}-${n}`;
  }
  used.add(id);
  return id;
}

export class DwgPageContent extends DwgElement {
  private spinner!: DwgSpinner;
  private sections!: HTMLDivElement;

  private legacy: Node | null = null;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('spinner', 'sections');
  }

  override async connectedCallback(): Promise<void> {
    this.legacy = this.querySelector('template')?.content.cloneNode(true) ?? null;
    await super.connectedCallback();
  }

  protected override async fullyParsedCallback(): Promise<void> {
    const data = await this.fetchPage();
    this.spinner.classList.add('hide');
    if (data?.sections) {
      this.renderSections(data.sections);
      this.setDescription(data.description ?? '');
    } else if (this.legacy) {
      this.sections.replaceChildren(this.legacy);
    }
    this.classList.add('rendered');
    this.dispatchEvent(new CustomEvent('page-content-rendered', { bubbles: true }));
  }

  private async fetchPage(): Promise<PageContentData | null> {
    try {
      const response = await fetch(
        internalHref(`server/page_content.php?page=${this.getAttribute('page-key') ?? ''}`)
      );
      return response.ok ? ((await response.json()) as PageContentData) : null;
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  private renderSections(sections: PageSection[]): void {
    const used = new Set(sections.map((section) => section.anchor));
    this.sections.replaceChildren(...sections.map((section) => this.buildSection(section, used)));
  }

  private buildSection(section: PageSection, used: Set<string>): HTMLElement {
    const wrapper = document.createElement('section');
    if (section.title) {
      wrapper.appendChild(this.buildHeading(section));
    }
    const special_tag = special_section_tags[section.special_key ?? ''];
    if (section.kind === 'special' && special_tag) {
      wrapper.appendChild(document.createElement(special_tag));
    } else if (section.kind === 'html') {
      const body = document.createElement('div');
      body.classList.add('section-content');
      setSafeHtml(body, section.html ?? '');
      for (const heading of body.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
        heading.id = uniqueId(slugify(heading.textContent ?? ''), used);
      }
      wrapper.appendChild(body);
    }
    return wrapper;
  }

  private buildHeading(section: PageSection): HTMLHeadingElement {
    const heading = document.createElement(section.level === 3 ? 'h3' : 'h2');
    heading.id = section.anchor;
    heading.classList.add(section.level === 3 ? 'section-subtitle' : 'section-title');
    setSafeHtml(heading, section.title);
    return heading;
  }

  private setDescription(description: string): void {
    if (!description) {
      return;
    }
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = description;
  }
}

customElements.define('dwg-page-content', DwgPageContent);

declare global {
  interface HTMLElementTagNameMap {
    'dwg-page-content': DwgPageContent;
  }
}
