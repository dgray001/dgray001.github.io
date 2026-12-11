import { DwgElement } from '@core/components/dwg_element';
import { PageSection } from '@core/components/page_content/page_content';
import { apiPost } from '@core/scripts/api';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { setSafeHtml } from '@core/scripts/sanitize';
import { internalHref } from '@core/scripts/url';
import { page_content_pages } from '@site/config/page_content';
import { CardHandlers, EditorSection, buildCard } from './page_section_card';

import html from './page_content.html';

import './page_content.scss';
import '@core/components/dialog_box/confirm_dialog/confirm_dialog';

const MAX_DESCRIPTION_LENGTH = 270;

interface PageContentResponse {
  legacy?: boolean;
  description?: string;
  sections?: PageSection[];
}

function toPayload(section: EditorSection): PageSection {
  const { kind, level, anchor, title, special_key, html } = section;
  return { kind, level, anchor, title, special_key, html };
}

export class CufPageContent extends DwgElement {
  private page_select!: HTMLSelectElement;
  private add_section!: HTMLButtonElement;
  private save_page!: HTMLButtonElement;
  private description!: HTMLTextAreaElement;
  private description_count!: HTMLDivElement;
  private section_list!: HTMLDivElement;
  private status_message!: HTMLDivElement;

  private page = '';
  private sections: EditorSection[] = [];
  private dirty = false;
  private handlers: CardHandlers = {
    move: (index, delta) => this.moveSection(index, delta),
    toggle: (index) => this.toggleSection(index),
    remove: (index) => this.removeSection(index),
    change: () => this.markDirty(),
  };

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'page_select',
      'add_section',
      'save_page',
      'description',
      'description_count',
      'section_list',
      'status_message'
    );
  }

  protected override async parsedCallback(): Promise<void> {
    for (const page of page_content_pages) {
      this.page_select.add(new Option(page.title, page.key));
    }
    this.page_select.addEventListener('change', () => this.requestPage(this.page_select.value));
    this.description.addEventListener('input', () => {
      this.markDirty();
      this.updateCount();
    });
    this.add_section.addEventListener('click', () => this.addSection());
    this.save_page.addEventListener('click', () => this.save());
    await this.loadPage(this.page_select.value);
  }

  private async loadPage(page: string): Promise<void> {
    try {
      const response = await fetch(internalHref(`server/page_content.php?page=${page}`));
      const data = (await response.json()) as PageContentResponse;
      if (!data.sections) {
        this.showStatus('Apply migration 006_page_content first', true);
        return;
      }
      this.page = page;
      this.dirty = false;
      this.description.value = data.description ?? '';
      this.sections = data.sections.map((section) => ({ ...section, open: false }));
      this.updateCount();
      this.render();
      this.showStatus('', false);
    } catch (error) {
      console.error(error);
      this.showStatus('Unable to load the page content', true);
    }
  }

  private render(): void {
    this.section_list.replaceChildren(
      ...this.sections.map((section, i) =>
        buildCard(section, i, this.sections.length, this.handlers)
      )
    );
  }

  private moveSection(index: number, delta: number): void {
    const [section] = this.sections.splice(index, 1);
    this.sections.splice(index + delta, 0, section);
    this.markDirty();
    this.render();
  }

  private toggleSection(index: number): void {
    this.sections[index].open = !this.sections[index].open;
    this.render();
  }

  private addSection(): void {
    this.sections.push({
      kind: 'html',
      level: 2,
      anchor: '',
      title: 'New Section',
      html: '<p></p>',
      open: true,
    });
    this.markDirty();
    this.render();
  }

  private removeSection(index: number): void {
    this.confirm('Delete this section?', () => {
      this.sections.splice(index, 1);
      this.markDirty();
      this.render();
    });
  }

  private requestPage(page: string): void {
    if (!this.dirty) {
      this.loadPage(page);
      return;
    }
    this.page_select.value = this.page;
    this.confirm('Discard your unsaved changes?', () => {
      this.page_select.value = page;
      this.loadPage(page);
    });
  }

  private confirm(question: string, onConfirmed: () => void): void {
    const dialog = document.createElement('dwg-confirm-dialog');
    dialog.setData({ question });
    dialog.addEventListener('confirmed', onConfirmed);
    this.appendChild(dialog);
  }

  private markDirty(): void {
    this.dirty = true;
  }

  private updateCount(): void {
    const length = this.description.value.length;
    this.description_count.textContent = `${length} / ${MAX_DESCRIPTION_LENGTH}`;
    this.description_count.classList.toggle('over', length > MAX_DESCRIPTION_LENGTH);
  }

  private async save(): Promise<void> {
    if (this.description.value.length > MAX_DESCRIPTION_LENGTH) {
      this.showStatus('The description is over 270 characters', true);
      return;
    }
    await recaptchaCallback(
      async () => {
        const res = await apiPost('admin_dashboard/page_content_save', {
          page: this.page,
          description: this.description.value,
          sections: this.sections.map(toPayload),
        });
        if (!res.success) {
          this.showStatus(res.error_message ?? 'Unable to save the page', true);
          return false;
        }
        await this.loadPage(this.page);
        this.showStatus('Saved page', false);
        return true;
      },
      this.save_page,
      this.status_message,
      'Saving'
    );
  }

  private showStatus(message: string, error: boolean): void {
    setSafeHtml(this.status_message, message);
    this.status_message.classList.toggle('error', error);
    this.status_message.classList.toggle('success', !error);
  }
}

customElements.define('cuf-page-content', CufPageContent);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-page-content': CufPageContent;
  }
}
