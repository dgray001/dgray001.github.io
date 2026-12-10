import { DwgElement } from '@core/components/dwg_element';

import html from './admin_dashboard.html';

import './admin_dashboard.scss';
import '../admin_header/admin_header';
import '../layouts/layout_sidebar/layout_sidebar';

export class CufAdminDashboard extends DwgElement {
  constructor() {
    super();
    this.htmlString = html;
    this.configureElements('header', 'admin_container', 'footer');
  }
}

customElements.define('cuf-admin-dashboard', CufAdminDashboard);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-admin-dashboard': CufAdminDashboard;
  }
}
