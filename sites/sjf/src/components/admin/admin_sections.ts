import { hasPermission } from '@core/scripts/session';

export interface AdminSectionInfo {
  key: string;
  title: string;
  tag: keyof HTMLElementTagNameMap;
}

export const adminSections: AdminSectionInfo[] = [
  { key: 'pageContent', title: 'Page Content', tag: 'sjf-page-content' },
  { key: 'resources', title: 'Resources', tag: 'sjf-resources' },
  { key: 'userManagement', title: 'User Management', tag: 'sjf-user-management' },
  { key: 'changelog', title: 'Changelog', tag: 'sjf-changelog' },
];

export function visibleSections(role: string): AdminSectionInfo[] {
  return adminSections.filter((section) => hasPermission(role, section.key));
}
