import { DwgElement } from '@core/components/dwg_element';
import { apiPost } from '@core/scripts/api';
import { setSafeHtml } from '@core/scripts/sanitize';
import { loggedInSync } from '@core/scripts/session';
import { internalHref } from '@core/scripts/url';

import html from './resource_list.html';

import './resource_list.scss';

/** A resource as returned to the public listing */
export declare interface ResourceData {
  id: number;
  title: string;
  summary: string;
  file_kind: string | null;
}

export function resourceFileUrl(id: number): string {
  return internalHref(`server/resource_file.php?id=${id}`);
}

export class SjfResourceList extends DwgElement {
  private resource_items!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElement('resource_items');
  }

  protected override async parsedCallback(): Promise<void> {
    const section = this.getAttribute('section') ?? '';
    const res = await apiPost<ResourceData[]>('resources_list', { section });
    this.resource_items.replaceChildren(...(res.data ?? []).map((r) => this.buildResource(r)));
  }

  private buildResource(resource: ResourceData): HTMLElement {
    const item = document.createElement('article');
    item.classList.add('resource');
    if (resource.title) {
      const title = document.createElement('h3');
      title.classList.add('resource-title');
      setSafeHtml(title, resource.title);
      item.appendChild(title);
    }
    if (resource.summary) {
      const summary = document.createElement('div');
      setSafeHtml(summary, resource.summary);
      item.appendChild(summary);
    }
    if (resource.file_kind) {
      item.appendChild(this.buildFile(resource));
    }
    return item;
  }

  private buildFile(resource: ResourceData): HTMLElement {
    const file = document.createElement('div');
    file.classList.add('resource-file');
    const is_video = resource.file_kind !== 'pdf';
    if (!loggedInSync()) {
      const login = document.createElement('a');
      login.href = internalHref(`login?redirect=${this.getAttribute('page') ?? ''}`);
      login.innerText = `Log in to ${is_video ? 'watch this video' : 'download this PDF'}`;
      file.appendChild(login);
    } else if (is_video) {
      const video = document.createElement('video');
      video.controls = true;
      video.preload = 'metadata';
      video.src = resourceFileUrl(resource.id);
      file.appendChild(video);
    } else {
      const link = document.createElement('a');
      link.href = resourceFileUrl(resource.id);
      link.target = '_blank';
      link.innerText = 'Download PDF';
      file.appendChild(link);
    }
    return file;
  }
}

customElements.define('sjf-resource-list', SjfResourceList);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-resource-list': SjfResourceList;
  }
}
