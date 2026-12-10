import { DwgElement } from '@core/components/dwg_element';
import { DwgSearchInput } from '@core/components/search_input/search_input';
import { apiPost } from '@core/scripts/api';
import { getCookie } from '@core/scripts/cookies';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { hasPermission } from '@core/scripts/session';
import { setSafeHtml } from '@core/scripts/sanitize';
import { CufMassEmailForm } from '../forms/mass_email_form/mass_email_form';
import { EditedUser, RowHandlers, buildEditRow, buildReadRow } from './user_table_row';
import { ActivatedFilter, ManagedUser, USER_ROLES, filterUsers, roleLabel } from './users';

import html from './user_management.html';

import './user_management.scss';
import '@core/components/search_input/search_input';
import '../forms/mass_email_form/mass_email_form';

const PAGE_SIZE = 50;

export class CufUserManagement extends DwgElement {
  private user_search!: DwgSearchInput;
  private role_filter!: HTMLSelectElement;
  private activated_filter!: HTMLSelectElement;
  private email_button!: HTMLButtonElement;
  private email_wrapper!: HTMLDivElement;
  private email_recipients!: HTMLDivElement;
  private mass_email_form!: CufMassEmailForm;
  private count_line!: HTMLDivElement;
  private select_all!: HTMLInputElement;
  private users_body!: HTMLTableSectionElement;
  private prev_page!: HTMLButtonElement;
  private page_label!: HTMLSpanElement;
  private next_page!: HTMLButtonElement;
  private status_message!: HTMLDivElement;

  private viewer_role = getCookie('role');
  private users: ManagedUser[] = [];
  private filtered: ManagedUser[] = [];
  private selected = new Set<number>();
  private query = '';
  private page = 0;
  private editing_id: number | undefined = undefined;
  private handlers: RowHandlers = {
    select: (id, selected) => this.setSelected([id], selected),
    edit: (id) => this.setEditing(id),
    save: (id, edited, button) => this.saveUser(id, edited, button),
    cancel: () => this.setEditing(undefined),
  };

  constructor() {
    super();
    this.htmlString = html;
    this.configureElements(
      'user_search',
      'role_filter',
      'activated_filter',
      'email_button',
      'email_wrapper',
      'email_recipients',
      'mass_email_form',
      'count_line',
      'select_all',
      'users_body',
      'prev_page',
      'page_label',
      'next_page',
      'status_message'
    );
  }

  protected override async parsedCallback(): Promise<void> {
    this.role_filter.add(new Option('All roles', ''));
    USER_ROLES.forEach((role) => this.role_filter.add(new Option(roleLabel(role), role)));
    if (!hasPermission(this.viewer_role, 'sendEmail')) {
      this.email_button.remove();
      this.email_wrapper.remove();
    }
    this.user_search.addEventListener('search-changed', (e: Event) => {
      this.query = (e as CustomEvent<string>).detail;
      this.applyFilters();
    });
    this.role_filter.addEventListener('change', () => this.applyFilters());
    this.activated_filter.addEventListener('change', () => this.applyFilters());
    this.select_all.addEventListener('change', () => {
      this.setSelected(
        this.filtered.map((user) => user.id),
        this.select_all.checked
      );
    });
    this.email_button.addEventListener('click', () => this.toggleEmailPanel());
    this.prev_page.addEventListener('click', () => this.setPage(this.page - 1));
    this.next_page.addEventListener('click', () => this.setPage(this.page + 1));
    await this.loadUsers();
  }

  private async loadUsers(): Promise<void> {
    const res = await apiPost<ManagedUser[]>('admin_dashboard/users_list', {});
    if (!res.success || !res.data) {
      this.showStatus(res.error_message ?? 'Could not load users', true);
      return;
    }
    this.users = res.data;
    this.applyFilters();
  }

  private applyFilters(keep_page = false): void {
    this.filtered = filterUsers(
      this.users,
      this.query,
      this.role_filter.value,
      this.activated_filter.value as ActivatedFilter
    );
    this.page = keep_page ? this.page : 0;
    this.editing_id = undefined;
    this.render();
  }

  private setPage(page: number): void {
    this.page = page;
    this.editing_id = undefined;
    this.render();
  }

  private setSelected(ids: number[], selected: boolean): void {
    ids.forEach((id) => (selected ? this.selected.add(id) : this.selected.delete(id)));
    this.render();
  }

  private setEditing(id: number | undefined): void {
    this.editing_id = id;
    this.render();
  }

  private canEdit(user: ManagedUser): boolean {
    return this.viewer_role === 'admin' || user.role === 'member';
  }

  private render(): void {
    const last_page = Math.max(0, Math.ceil(this.filtered.length / PAGE_SIZE) - 1);
    this.page = Math.min(this.page, last_page);
    const visible = this.filtered.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);
    this.users_body.replaceChildren(
      ...visible.map((user) =>
        user.id === this.editing_id
          ? buildEditRow(user, this.viewer_role === 'admin', this.handlers)
          : buildReadRow(user, this.selected.has(user.id), this.canEdit(user), this.handlers)
      )
    );
    this.count_line.textContent = `${this.filtered.length} of ${this.users.length} users match, ${this.selected.size} selected`;
    this.select_all.checked =
      this.filtered.length > 0 && this.filtered.every((user) => this.selected.has(user.id));
    this.page_label.textContent = `Page ${this.page + 1} of ${last_page + 1}`;
    this.prev_page.disabled = this.page === 0;
    this.next_page.disabled = this.page >= last_page;
    this.refreshEmailRecipients();
  }

  private toggleEmailPanel(): void {
    if (this.email_wrapper.classList.contains('show')) {
      this.email_wrapper.classList.remove('show');
    } else if (this.selected.size === 0) {
      this.showStatus('Select at least one user to email', true);
      return;
    } else {
      this.email_wrapper.classList.add('show');
    }
    this.email_button.classList.toggle('open', this.email_wrapper.classList.contains('show'));
    this.refreshEmailRecipients();
  }

  private refreshEmailRecipients(): void {
    if (!this.email_wrapper.classList.contains('show')) {
      return;
    }
    if (this.selected.size === 0) {
      this.toggleEmailPanel();
      return;
    }
    this.mass_email_form.setRecipients([...this.selected]);
    this.email_recipients.textContent = `Sending to ${this.selected.size} selected users`;
  }

  private async saveUser(id: number, edited: EditedUser, button: HTMLButtonElement): Promise<void> {
    await recaptchaCallback(
      async () => {
        const res = await apiPost('admin_dashboard/users_save', { id, ...edited });
        if (!res.success) {
          this.showStatus(res.error_message ?? 'An unknown error occurred saving the user', true);
          return false;
        }
        Object.assign(this.users.find((user) => user.id === id) ?? {}, edited);
        this.applyFilters(true);
        this.showStatus('User saved', false);
        return true;
      },
      button,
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

customElements.define('cuf-user-management', CufUserManagement);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-user-management': CufUserManagement;
  }
}
