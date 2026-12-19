import { DwgElement } from '@core/components/dwg_element';
import { apiPost } from '@core/scripts/api';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { setSafeHtml } from '@core/scripts/sanitize';
import { renameFile } from '@core/scripts/util';
import { pageToName } from '../../common/util';
import { ResourceData } from '../../common/resource_list/resource_list';
import { resource_sections } from '@site/config/resources';

import html from './resources.html';

import './resources.scss';
import '@core/components/dialog_box/confirm_dialog/confirm_dialog';

export class SjfResources extends DwgElement {
  private section_select!: HTMLSelectElement;
  private new_button!: HTMLButtonElement;
  private form_wrapper!: HTMLDivElement;
  private resource_title!: HTMLInputElement;
  private resource_summary!: HTMLTextAreaElement;
  private resource_file!: HTMLInputElement;
  private save_button!: HTMLButtonElement;
  private cancel_button!: HTMLButtonElement;
  private status_message!: HTMLDivElement;
  private resource_list!: HTMLDivElement;

  private editing_id: number | undefined = undefined;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'section_select',
      'new_button',
      'form_wrapper',
      'resource_title',
      'resource_summary',
      'resource_file',
      'save_button',
      'cancel_button',
      'status_message',
      'resource_list'
    );
  }

  protected override async parsedCallback(): Promise<void> {
    for (const section of resource_sections) {
      this.section_select.add(new Option(pageToName(section), section));
    }
    this.section_select.addEventListener('change', () => {
      this.setFormOpen(false);
      this.loadResources();
    });
    this.new_button.addEventListener('click', () => this.openForm());
    this.cancel_button.addEventListener('click', () => this.setFormOpen(false));
    this.save_button.addEventListener('click', () =>
      recaptchaCallback(() => this.save(), this.save_button, this.status_message, 'Saving')
    );
    await this.loadResources();
  }

  private async loadResources(): Promise<void> {
    const res = await apiPost<ResourceData[]>('resources_list', {
      section: this.section_select.value,
    });
    if (!res.success) {
      this.showStatus(res.error_message ?? 'Unable to load resources', true);
      return;
    }
    this.resource_list.replaceChildren(...(res.data ?? []).map((r) => this.resourceRow(r)));
  }

  private resourceRow(resource: ResourceData): HTMLDivElement {
    const row = document.createElement('div');
    row.classList.add('resource');
    const label = document.createElement('span');
    label.classList.add('label');
    const file = resource.file_kind ? ` [${resource.file_kind}]` : '';
    label.textContent = `${resource.title || '(no title)'}${file}`;
    row.append(
      label,
      this.rowButton('Edit', () => this.openForm(resource)),
      this.rowButton('Delete', () => this.confirmDelete(resource))
    );
    return row;
  }

  private rowButton(text: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.textContent = text;
    button.addEventListener('click', onClick);
    return button;
  }

  private openForm(resource?: ResourceData): void {
    this.editing_id = resource?.id;
    this.resource_title.value = resource?.title ?? '';
    this.resource_summary.value = resource?.summary ?? '';
    this.resource_file.value = '';
    this.setFormOpen(true);
  }

  private setFormOpen(open: boolean): void {
    this.form_wrapper.classList.toggle('show', open);
  }

  private async save(): Promise<boolean> {
    const res = await apiPost<{ id: number }>('admin_dashboard/resources_save', {
      id: this.editing_id,
      section: this.section_select.value,
      title: this.resource_title.value,
      summary: this.resource_summary.value,
    });
    const file = this.resource_file.files?.[0];
    if (res.success && file) {
      const file_res = await apiPost(
        'admin_dashboard/resources_file',
        renameFile(file, `${res.data?.id}.upload`)
      );
      res.success = file_res.success;
      res.error_message = file_res.error_message;
    }
    this.showStatus(
      res.success ? 'Saved resource' : (res.error_message ?? 'Unable to save'),
      !res.success
    );
    if (res.success) {
      this.setFormOpen(false);
    }
    await this.loadResources();
    return res.success;
  }

  private confirmDelete(resource: ResourceData): void {
    const dialog = document.createElement('dwg-confirm-dialog');
    dialog.setData({ question: `Delete "${resource.title || '(no title)'}" and its file?` });
    dialog.addEventListener('confirmed', async () => {
      const res = await apiPost('admin_dashboard/resources_delete', { id: resource.id });
      this.showStatus(
        res.success ? 'Deleted resource' : (res.error_message ?? 'Unable to delete'),
        !res.success
      );
      await this.loadResources();
    });
    this.appendChild(dialog);
  }

  private showStatus(message: string, error: boolean): void {
    setSafeHtml(this.status_message, message);
    this.status_message.classList.toggle('error', error);
    this.status_message.classList.toggle('success', !error);
  }
}

customElements.define('sjf-resources', SjfResources);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-resources': SjfResources;
  }
}
