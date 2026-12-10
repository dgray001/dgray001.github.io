import { CufDashboardSection } from './dashboard_section/dashboard_section';

import './dashboard_section/dashboard_section';

export function createFocusedSection(key: string): CufDashboardSection {
  const section = document.createElement('cuf-dashboard-section');
  section.setAttribute('section', key);
  section.setAttribute('start-open', 'true');
  section.setAttribute('hide-title', 'true');
  return section;
}
