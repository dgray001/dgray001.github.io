import { DwgElement } from '@core/components/dwg_element';
import { DwgSearchInput } from '@core/components/search_input/search_input';
import { apiPost } from '@core/scripts/api';
import { setSafeHtml } from '@core/scripts/sanitize';

import html from './changelog.html';

import './changelog.scss';
import '@core/components/search_input/search_input';

const PAGE_SIZE = 50;

interface ChangelogEntry {
  id: number;
  changed_at: number | string;
  user_email: string;
  action: string;
  target: string;
  old_value: string | null;
  new_value: string | null;
}

interface ChangelogPage {
  total: number;
  rows: ChangelogEntry[];
}

function textCell(text: string): HTMLTableCellElement {
  const cell = document.createElement('td');
  cell.textContent = text;
  return cell;
}

export class CufChangelog extends DwgElement {
  private changelog_search!: DwgSearchInput;
  private count_line!: HTMLDivElement;
  private changelog_body!: HTMLTableSectionElement;
  private prev_page!: HTMLButtonElement;
  private page_label!: HTMLSpanElement;
  private next_page!: HTMLButtonElement;
  private status_message!: HTMLDivElement;

  private query = '';
  private page = 0;
  private total = 0;
  private search_timeout: number | undefined = undefined;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'changelog_search',
      'count_line',
      'changelog_body',
      'prev_page',
      'page_label',
      'next_page',
      'status_message'
    );
  }

  protected override async parsedCallback(): Promise<void> {
    this.changelog_search.addEventListener('search-changed', (e: Event) => {
      this.query = (e as CustomEvent<string>).detail;
      window.clearTimeout(this.search_timeout);
      this.search_timeout = window.setTimeout(() => this.load(0), 300);
    });
    this.prev_page.addEventListener('click', () => this.load(this.page - 1));
    this.next_page.addEventListener('click', () => this.load(this.page + 1));
    await this.load(0);
  }

  private async load(page: number): Promise<void> {
    const response = await apiPost<ChangelogPage>('admin_dashboard/changelog_list', {
      page,
      query: this.query,
    });
    if (!response.success || !response.data) {
      setSafeHtml(this.status_message, response.error_message ?? 'Unable to load the changelog');
      return;
    }
    this.status_message.textContent = '';
    this.page = page;
    this.total = response.data.total;
    this.render(response.data.rows);
  }

  private render(rows: ChangelogEntry[]): void {
    const last_page = Math.max(0, Math.ceil(this.total / PAGE_SIZE) - 1);
    this.count_line.textContent = `${this.total} changes`;
    this.page_label.textContent = `Page ${this.page + 1} of ${last_page + 1}`;
    this.prev_page.disabled = this.page === 0;
    this.next_page.disabled = this.page >= last_page;
    this.changelog_body.replaceChildren(...rows.map((row) => this.buildRow(row)));
  }

  private buildRow(entry: ChangelogEntry): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.append(
      textCell(new Date(Number(entry.changed_at) * 1000).toLocaleString()),
      textCell(entry.user_email),
      textCell(entry.action),
      textCell(entry.target),
      textCell(entry.old_value ?? '-'),
      textCell(entry.new_value ?? '-')
    );
    return row;
  }
}

customElements.define('cuf-changelog', CufChangelog);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-changelog': CufChangelog;
  }
}
