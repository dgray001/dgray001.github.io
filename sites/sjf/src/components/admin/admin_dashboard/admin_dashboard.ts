import { DwgElement } from '@core/components/dwg_element';

import html from './admin_dashboard.html';

import './admin_dashboard.scss';
import '../../common/header/header';
import '../layouts/layout_sidebar/layout_sidebar';

export class SjfAdminDashboard extends DwgElement {
  constructor() {
    super();
    this.htmlString = html;
  }
}

customElements.define('sjf-admin-dashboard', SjfAdminDashboard);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-admin-dashboard': SjfAdminDashboard;
  }
}
