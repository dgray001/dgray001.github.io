import { DwgElement } from '@core/components/dwg_element';
import { apiPost } from '@core/scripts/api';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { setSafeHtml } from '@core/scripts/sanitize';

import html from './migrations.html';

import './migrations.scss';

export declare interface MigrationStatus {
  name: string;
  applied: boolean;
}

export class DwgMigrations extends DwgElement {
  private migration_list!: HTMLDivElement;
  private status_message!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('migration_list', 'status_message');
  }

  protected override async parsedCallback(): Promise<void> {
    await this.refresh();
  }

  private async refresh(): Promise<void> {
    const res = await apiPost<MigrationStatus[]>('admin_dashboard/migrations', {});
    if (!res.success || !res.data) {
      setSafeHtml(this.status_message, res.error_message ?? 'Unable to load migrations');
      return;
    }
    const next = res.data.find((m) => !m.applied);
    this.migration_list.replaceChildren(...res.data.map((m) => this.migrationRow(m, m === next)));
  }

  private migrationRow(migration: MigrationStatus, is_next: boolean): HTMLDivElement {
    const row = document.createElement('div');
    row.classList.add('migration');
    row.innerText = `${migration.name}: ${migration.applied ? 'applied' : 'unapplied'}`;
    if (is_next) {
      const button = document.createElement('button');
      button.innerText = 'Apply';
      button.addEventListener('click', () => this.apply(migration.name, button));
      row.appendChild(button);
    }
    return row;
  }

  private async apply(name: string, button: HTMLButtonElement): Promise<void> {
    await recaptchaCallback(
      async () => {
        const res = await apiPost('admin_dashboard/migrations_apply', { name });
        if (!res.success) {
          setSafeHtml(this.status_message, res.error_message ?? 'Unable to apply migration');
          return false;
        }
        await this.refresh();
        return true;
      },
      button,
      this.status_message,
      'Applying'
    );
  }
}

customElements.define('dwg-migrations', DwgMigrations);

declare global {
  interface HTMLElementTagNameMap {
    'dwg-migrations': DwgMigrations;
  }
}
