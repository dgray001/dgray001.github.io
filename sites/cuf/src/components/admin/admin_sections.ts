import { hasPermission } from '@core/scripts/session';

export interface AdminSectionInfo {
  key: string;
  title: string;
  available: boolean;
}

export const adminSections: AdminSectionInfo[] = [
  { key: 'userManagement', title: 'User Management', available: true },
  { key: 'layWitness', title: 'Lay Witness', available: true },
  { key: 'positionPapers', title: 'Position Papers', available: true },
  { key: 'news', title: 'News', available: true },
  { key: 'chapters', title: 'CUF Chapters', available: true },
  { key: 'jobsAvailable', title: 'Jobs Available', available: true },
  { key: 'prayer', title: 'CUF Prayer', available: true },
  { key: 'involvement', title: 'Join Us Sidebar', available: true },
  { key: 'faithFacts', title: 'Faith Facts', available: true },
  { key: 'links', title: 'Links', available: true },
  { key: 'pageContent', title: 'Page Content', available: true },
  { key: 'changelog', title: 'Changelog', available: true },
];

export function visibleSections(role: string): AdminSectionInfo[] {
  return adminSections.filter((section) => hasPermission(role, section.key));
}
