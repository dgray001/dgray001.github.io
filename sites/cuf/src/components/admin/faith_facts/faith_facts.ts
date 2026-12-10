import { DwgElement } from '@core/components/dwg_element';
import { DwgSearchInput } from '@core/components/search_input/search_input';
import { fetchContent } from '@core/data/data_control';
import { apiPost } from '@core/scripts/api';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { renameFile } from '@core/scripts/util';
import { setSafeHtml } from '@core/scripts/sanitize';
import {
  FaithFactCategoryData,
  FaithFactData,
} from '../../common/faith_fact_category/faith_fact_category';
import { FaithFactsData } from '../../common/faith_fact_category_list/faith_fact_category_list';
import { CufFaithFactsForm } from '../forms/faith_facts_form/faith_facts_form';

import html from './faith_facts.html';

import './faith_facts.scss';
import '@core/components/search_input/search_input';
import '@core/components/dialog_box/confirm_dialog/confirm_dialog';
import '../forms/faith_facts_form/faith_facts_form';

type FaithFactRow = FaithFactData & { id: number };

export class CufFaithFacts extends DwgElement {
  private category_select!: HTMLSelectElement;
  private new_button!: HTMLButtonElement;
  private form_wrapper!: HTMLDivElement;
  private fact_form!: CufFaithFactsForm;
  private pdf_input!: HTMLInputElement;
  private status_message!: HTMLDivElement;
  private fact_search!: DwgSearchInput;
  private fact_list!: HTMLDivElement;

  private editing_id: number | undefined = undefined;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'category_select',
      'new_button',
      'form_wrapper',
      'fact_form',
      'pdf_input',
      'status_message',
      'fact_search',
      'fact_list'
    );
  }

  protected override async parsedCallback(): Promise<void> {
    const index = await fetchContent<FaithFactsData>('faith_facts');
    for (const category of index.faith_fact_categories ?? []) {
      this.category_select.add(new Option(category.category_display, category.category));
    }
    this.category_select.addEventListener('change', () => this.loadFacts());
    this.fact_search.addEventListener('search-changed', (e: Event) => {
      this.filterFacts((e as CustomEvent<string>).detail);
    });
    this.new_button.addEventListener('click', () => {
      if (this.form_wrapper.classList.contains('show')) {
        this.setFormOpen(false);
      } else {
        this.openForm();
      }
    });
    this.fact_form.setSubmitCallback(async () => {
      if (!this.fact_form.validate()) {
        return;
      }
      await recaptchaCallback(
        () => this.save(),
        this.fact_form.getSubmitButton(),
        this.status_message,
        'Saving'
      );
    });
    await this.loadFacts();
  }

  private async loadFacts(): Promise<void> {
    const response = await fetch(
      `${BASE_PATH}/server/content.php?key=faith_facts&category=${this.category_select.value}`
    );
    const category = (await response.json()) as FaithFactCategoryData;
    this.fact_search.clear();
    this.fact_list.replaceChildren(
      ...(category.faith_facts as FaithFactRow[]).map((fact) => this.factRow(fact))
    );
  }

  private factRow(fact: FaithFactRow): HTMLDivElement {
    const row = document.createElement('div');
    row.classList.add('fact');
    row.dataset.text = `${fact.title} ${fact.question ?? ''} ${fact.summary}`.toLowerCase();
    const title = document.createElement('span');
    title.classList.add('title');
    setSafeHtml(title, fact.title);
    const edit = this.rowButton('Edit', () => this.openForm(fact));
    const remove = this.rowButton('Delete', () => this.confirmDelete(fact));
    row.append(title, edit, remove);
    return row;
  }

  private rowButton(text: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.innerText = text;
    button.addEventListener('click', onClick);
    return button;
  }

  private openForm(fact?: FaithFactRow): void {
    this.editing_id = fact?.id;
    this.fact_form.clearData();
    this.pdf_input.value = '';
    if (fact) {
      this.fact_form.setData(fact);
    }
    this.setFormOpen(true);
  }

  private setFormOpen(open: boolean): void {
    this.form_wrapper.classList.toggle('show', open);
    this.new_button.classList.toggle('open', open);
    this.new_button.innerText = open ? 'Cancel' : 'New Faith Fact';
  }

  private async save(): Promise<boolean> {
    const payload = {
      ...this.fact_form.getData(),
      category: this.category_select.value,
      id: this.editing_id,
    };
    const res = await apiPost<{ id: number }>('admin_dashboard/faith_facts_save', payload);
    const file = this.pdf_input.files?.[0];
    if (res.success && file) {
      const pdf_res = await apiPost(
        'admin_dashboard/faith_facts_file',
        renameFile(file, `${res.data?.id}.pdf`)
      );
      res.success = pdf_res.success;
      res.error_message = pdf_res.error_message;
    }
    this.showStatus(res.success, res.error_message || 'Saved faith fact');
    if (res.success) {
      this.setFormOpen(false);
      await this.loadFacts();
    }
    return res.success;
  }

  private confirmDelete(fact: FaithFactRow): void {
    const dialog = document.createElement('dwg-confirm-dialog');
    dialog.setData({ question: `Delete "${fact.title}" and its PDF?` });
    dialog.addEventListener('confirmed', async () => {
      const res = await apiPost('admin_dashboard/faith_facts_delete', { id: fact.id });
      this.showStatus(res.success, res.error_message || 'Deleted faith fact');
      await this.loadFacts();
    });
    this.appendChild(dialog);
  }

  private showStatus(success: boolean, message: string): void {
    setSafeHtml(this.status_message, message);
    this.status_message.classList.toggle('success', success);
    this.status_message.classList.toggle('error', !success);
  }

  private filterFacts(query: string): void {
    for (const row of this.fact_list.children) {
      const text = (row as HTMLElement).dataset.text ?? '';
      row.classList.toggle('hide', !!query && !text.includes(query));
    }
  }
}

customElements.define('cuf-faith-facts', CufFaithFacts);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-faith-facts': CufFaithFacts;
  }
}
