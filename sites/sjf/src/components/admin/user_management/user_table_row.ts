import { ManagedUser, USER_ROLES, lastLoginLabel, roleLabel } from './users';

/** The fields of a user that can be edited */
export interface EditedUser {
  email: string;
  role: string;
  activated: boolean;
}

/** Callbacks the table rows use to talk to the user management page */
export interface RowHandlers {
  select(id: number, selected: boolean): void;
  edit(id: number): void;
  save(id: number, edited: EditedUser, button: HTMLButtonElement): void;
  cancel(): void;
}

function checkbox(checked: boolean): HTMLInputElement {
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = checked;
  return box;
}

function button(label: string): HTMLButtonElement {
  const el = document.createElement('button');
  el.textContent = label;
  return el;
}

/** Builds the normal row for a user */
export function buildReadRow(
  user: ManagedUser,
  selected: boolean,
  can_edit: boolean,
  handlers: RowHandlers
): HTMLTableRowElement {
  const row = document.createElement('tr');
  const select_box = checkbox(selected);
  select_box.addEventListener('change', () => handlers.select(user.id, select_box.checked));
  row.insertCell().appendChild(select_box);
  row.insertCell().textContent = user.name;
  row.insertCell().textContent = user.email;
  row.insertCell().textContent = user.phone;
  row.insertCell().textContent = roleLabel(user.role);
  row.insertCell().textContent = user.activated ? 'Yes' : 'No';
  row.insertCell().textContent = lastLoginLabel(user.last_logged_in);
  const actions = row.insertCell();
  if (can_edit) {
    const edit_button = button('Edit');
    edit_button.addEventListener('click', () => handlers.edit(user.id));
    actions.appendChild(edit_button);
  }
  return row;
}

/** Builds the row used while a user is being edited */
export function buildEditRow(
  user: ManagedUser,
  can_change_role: boolean,
  handlers: RowHandlers
): HTMLTableRowElement {
  const row = document.createElement('tr');
  row.classList.add('editing');
  row.insertCell();
  const email_input = document.createElement('input');
  email_input.type = 'email';
  email_input.value = user.email;
  row.insertCell().textContent = user.name;
  row.insertCell().appendChild(email_input);
  row.insertCell().textContent = user.phone;
  const role_select = document.createElement('select');
  USER_ROLES.forEach((role) => role_select.add(new Option(roleLabel(role), role)));
  role_select.value = user.role;
  role_select.disabled = !can_change_role;
  row.insertCell().appendChild(role_select);
  const activated_box = checkbox(user.activated);
  row.insertCell().appendChild(activated_box);
  row.insertCell().textContent = lastLoginLabel(user.last_logged_in);
  const save_button = button('Save');
  save_button.addEventListener('click', () =>
    handlers.save(
      user.id,
      {
        email: email_input.value.trim(),
        role: role_select.value,
        activated: activated_box.checked,
      },
      save_button
    )
  );
  const cancel_button = button('Cancel');
  cancel_button.addEventListener('click', () => handlers.cancel());
  row.insertCell().append(save_button, cancel_button);
  return row;
}
