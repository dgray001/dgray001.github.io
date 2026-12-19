/** A user as listed on the user management page */
export interface ManagedUser {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: string;
  activated: boolean;
  last_logged_in: number | null;
}

/** Every role a user can have, in display order */
export const USER_ROLES: string[] = ['admin', 'admin_assistant', 'employee', 'member'];

/** Value of the activated filter */
export type ActivatedFilter = '' | 'yes' | 'no';

/** Converts a role key to display text */
export function roleLabel(role: string): string {
  return role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Returns the users matching the search text (lowercase), role and activated filters */
export function filterUsers(
  users: ManagedUser[],
  query: string,
  role: string,
  activated: ActivatedFilter
): ManagedUser[] {
  return users.filter(
    (user) =>
      user.email.toLowerCase().includes(query) &&
      (!role || user.role === role) &&
      (!activated || user.activated === (activated === 'yes'))
  );
}

/** Formats a unix timestamp in seconds as a date, or a dash if the user never logged in */
export function lastLoginLabel(last_logged_in: number | null): string {
  return last_logged_in ? new Date(last_logged_in * 1000).toLocaleDateString() : '-';
}
