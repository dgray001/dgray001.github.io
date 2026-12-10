import { apiGetFile } from '@core/scripts/api';
import { getCookie } from '@core/scripts/cookies';
import { hasPermission } from '@core/scripts/session';
import { downloadBlob } from '@core/scripts/util';
import { setSafeHtml } from '@core/scripts/sanitize';
import { DwgElement } from '@core/components/dwg_element';
import { FaithFactData } from '../faith_fact_category/faith_fact_category';

import html from './faith_fact.html';

import './faith_fact.scss';
import '@core/components/dialog_box/message_dialog/message_dialog';

export class CufFaithFact extends DwgElement {
  private title_el!: HTMLButtonElement;
  private content_el!: HTMLDivElement;
  private question!: HTMLDivElement;
  private question_text!: HTMLDivElement;
  private summary_text!: HTMLDivElement;
  private download!: HTMLButtonElement;

  private faith_fact!: FaithFactData;
  private category_name!: string;
  private showing = false;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'title_el',
      'content_el',
      'question',
      'question_text',
      'summary_text',
      'download'
    );
  }

  protected override parsedCallback(): void {
    if (!this.faith_fact || !this.category_name) {
      console.error('Need to set faith fact before attaching to dom');
      return;
    }
    setSafeHtml(this.title_el, this.faith_fact.title.toUpperCase());
    if (this.faith_fact.question) {
      setSafeHtml(this.question_text, this.faith_fact.question);
    } else {
      this.question.remove();
    }
    setSafeHtml(this.summary_text, this.faith_fact.summary);
    this.title_el.addEventListener('click', () => {
      this.showing = !this.showing;
      this.content_el.classList.toggle('showing', this.showing);
    });
    const role = getCookie('role');
    if (hasPermission(role, 'downloadFaithFacts') && this.faith_fact.has_pdf === false) {
      this.showMissingPdfMessage();
      this.download.remove();
    } else if (hasPermission(role, 'downloadFaithFacts')) {
      this.download.addEventListener('click', async () => {
        let filename = this.faith_fact.title
          .toLowerCase()
          .replace(/<[^>]*>/g, '')
          .trim()
          .replaceAll(' ', '_')
          .replaceAll('-', '_');
        for (const c of [':', '?', ',', "'", '"', '.', '‘', '’', '“', '”', '!']) {
          filename = filename.replaceAll(c, '');
        }
        filename = filename.trim();
        const blob = await apiGetFile('download_faith_fact', {
          category: this.category_name.toLowerCase().replaceAll(' ', '_').trim(),
          filename,
        });
        if (!blob) {
          const dialog = document.createElement('dwg-message-dialog');
          dialog.setData({ message: 'This faith fact PDF could not be downloaded.' });
          this.appendChild(dialog);
          return;
        }
        downloadBlob(blob, `${filename}.pdf`);
      });
    } else {
      this.download.remove();
    }
  }

  private showMissingPdfMessage(): void {
    if (this.content_el.querySelector('.missing-pdf')) {
      return;
    }
    const message = document.createElement('div');
    message.classList.add('missing-pdf');
    message.innerText = 'No PDF is available for this faith fact yet.';
    this.download.after(message);
  }

  setFaithFact(faith_fact: FaithFactData, category_name: string) {
    this.faith_fact = faith_fact;
    this.category_name = category_name;
  }
}

customElements.define('cuf-faith-fact', CufFaithFact);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-faith-fact': CufFaithFact;
  }
}
