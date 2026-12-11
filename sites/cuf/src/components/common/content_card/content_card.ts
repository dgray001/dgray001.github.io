import { JsonData, JsonDataContent, fetchContent } from '@core/data/data_control';
import { until } from '@core/scripts/util';
import { safeUrl, setSafeHtml } from '@core/scripts/sanitize';
import { DwgElement } from '@core/components/dwg_element';

import html from './content_card.html';

import './content_card.scss';

enum ContentCardType {
  NORMAL,
  FADE_IN,
}

export class CufContentCard extends DwgElement {
  private header!: HTMLDivElement;
  private header_text!: HTMLAnchorElement;
  private img_wrapper!: HTMLDivElement;
  private content!: HTMLDivElement;

  private content_key = '';
  private card_type: ContentCardType = ContentCardType.NORMAL;

  private json_data!: JsonData<JsonDataContent>;
  private collapsible = false;
  private start_closed = false;
  private fade_in = false;
  private fixed_height = 0;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('header', 'header_text', 'img_wrapper', 'content');
  }

  protected override async parsedCallback(): Promise<void> {
    this.classList.add('hidden');
    this.content_key = this.attributes.getNamedItem('content-key')?.value ?? '';
    this.collapsible = !!(this.attributes.getNamedItem('collapsible')?.value ?? '');
    this.start_closed = !!(this.attributes.getNamedItem('start-closed')?.value ?? '');
    this.fade_in = !!(this.attributes.getNamedItem('fade-in')?.value ?? '');
    this.fixed_height = parseFloat(this.attributes.getNamedItem('fixed-height')?.value ?? '') ?? 0;
    if (!this.content_key) {
      console.error('Must set content key for content card');
      return;
    }
    if (this.fixed_height) {
      this.classList.add('fixed-height');
      this.style.setProperty('--fixed-height', this.fixed_height.toString());
    }
    if (!!this.fixed_height || this.start_closed) {
      this.fetchAndSetContent();
    } else {
      await this.fetchAndSetContent();
    }
  }

  private async fetchAndSetContent(): Promise<void> {
    this.json_data = await fetchContent<JsonData<JsonDataContent>>(this.content_key);
    this.setContent();
    if (this.fade_in) {
      this.card_type = ContentCardType.FADE_IN;
    }
    switch (this.card_type) {
      case ContentCardType.FADE_IN:
        if (this.fixed_height < 1) {
          console.error('Must set fixed height for fade in content card');
          break;
        }
        this.fadeInLogic();
        break;
      default:
        break;
    }
    if (this.collapsible) {
      if (this.start_closed) {
        this.classList.add('closed');
      }
      this.header.addEventListener('click', () => {
        this.classList.toggle('closed');
      });
    } else {
      this.img_wrapper.remove();
    }
  }

  protected override async fullyParsedCallback(): Promise<void> {
    await until(() => this.clientWidth > 0);
    this.style.setProperty('--width', `${this.clientWidth.toString()}px`);
    this.classList.remove('hidden');
  }

  private setContent() {
    this.header_text.innerText = this.json_data.header;
    if (this.json_data.headerlink && safeUrl(this.json_data.headerlink)) {
      this.header_text.href = this.json_data.headerlink;
    }
    const contents: JsonDataContent[] = [];
    if (this.json_data.subheader) {
      contents.push(this.json_data.subheader);
    }
    if (this.content_key !== 'chapters') {
      contents.push(...this.json_data.content);
    }
    if (contents.length === 0) {
      this.remove();
      return;
    }
    const spacer = (): HTMLHRElement => {
      const hr = document.createElement('hr');
      hr.classList.add('element-spacer');
      return hr;
    };
    this.content.replaceChildren(
      ...contents.flatMap((content, i) => {
        const element = this.contentElement(content);
        return i ? [spacer(), element] : [element];
      })
    );
  }

  private contentElement(content: JsonDataContent): HTMLDivElement {
    const element = document.createElement('div');
    element.classList.add('content-element');
    if (content.title) {
      element.appendChild(this.titleElement(content.title, content.titlelink));
    }
    if (content.description) {
      const description = document.createElement('div');
      setSafeHtml(description, content.description);
      element.appendChild(description);
    }
    return element;
  }

  private titleElement(title: string, titlelink?: string): HTMLDivElement {
    const element = document.createElement('div');
    element.classList.add('element-title');
    if (!titlelink || !safeUrl(titlelink)) {
      setSafeHtml(element, title);
      return element;
    }
    const link = document.createElement('a');
    link.href = titlelink;
    link.addEventListener('click', (e) => e.stopPropagation());
    setSafeHtml(link, title);
    element.appendChild(link);
    return element;
  }

  private fadeInLogic() {
    this.classList.add('fade-in');
    const fade_time = 450;
    let card_fade_src = '';
    switch (this.content_key) {
      case 'involvement':
        card_fade_src = '/images/paintings/cards/annunciation.jpg';
        break;
      case 'chapters':
        card_fade_src = '/images/paintings/cards/assumption.jpg';
        break;
      case 'position_papers':
        card_fade_src = '/images/paintings/cards/ghent_almighty.jpg';
        break;
      case 'jobs_available':
        card_fade_src = '/images/paintings/cards/ghent_mary.jpg';
        break;
      default:
        console.error(`Unrecognized fade in content key: ${this.content_key}`);
        break;
    }
    const img_el = document.createElement('img');
    img_el.src = card_fade_src;
    img_el.id = 'fade-image';
    img_el.draggable = false;
    const card_name = document.createElement('div');
    card_name.id = 'card-name';
    card_name.innerText = this.json_data.header;
    const img_wrap_el = document.createElement('div');
    img_wrap_el.id = 'fade-image-wrapper';
    img_wrap_el.style.setProperty('transition', `opacity ${fade_time}ms`);
    img_wrap_el.addEventListener('click', () => {
      img_wrap_el.style.setProperty('opacity', '0');
      setTimeout(() => {
        img_wrap_el.setAttribute('style', 'display: none;');
      }, fade_time);
    });
    img_wrap_el.appendChild(img_el);
    img_wrap_el.appendChild(card_name);
    this.appendChild(img_wrap_el);
  }
}

customElements.define('cuf-content-card', CufContentCard);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-content-card': CufContentCard;
  }
}
