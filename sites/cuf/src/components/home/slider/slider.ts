import { DwgElement } from '@core/components/dwg_element';
import { until } from '@core/scripts/util';
import { internalHref } from '@core/scripts/url';

import html from './slider.html';

import './slider.scss';

export class CufSlider extends DwgElement {
  private wrapper!: HTMLDivElement;

  private img_map = new Map<string, HTMLImageElement>();
  private last_scale_used = 0;

  constructor() {
    super();
    this.htmlString = html;
    this.configureElement('wrapper');
  }

  protected override parsedCallback(): void {
    const pictures: string[] = [
      'information_services',
      'faith_facts',
      'lay_witness',
      'faith_and_life_series',
    ];
    for (const picture of pictures) {
      const container = document.createElement('a');
      container.classList.add('container');
      container.href = internalHref(picture);
      const img = document.createElement('img');
      img.draggable = false;
      img.alt = this.imageName(picture);
      this.img_map.set(this.imageName(picture), img);
      const label = document.createElement('span');
      label.classList.add('label');
      label.textContent = this.imageText(picture);
      if (picture === 'faith_facts') {
        label.classList.add('ff');
      }
      container.append(img, label);
      this.wrapper.appendChild(container);
    }
    this.updateImageSrcs();
    window.addEventListener('resize', this.updateImageSrcs.bind(this));
  }

  private imageName(image: string): string {
    switch (image) {
      case 'information_services':
        return 'calling_of_apostles';
      case 'faith_facts':
        return 'birth_st_mary';
      case 'lay_witness':
        return 'last_supper';
      case 'faith_and_life_series':
        return 'mystique';
      default:
        return '';
    }
  }

  private imageText(image: string): string {
    switch (image) {
      case 'information_services':
        return 'Information\nServices';
      case 'faith_facts':
        return 'Faith\nFacts';
      case 'lay_witness':
        return 'Lay\nWitness';
      case 'faith_and_life_series':
        return 'Faith and\nLife Series';
      default:
        return '';
    }
  }

  async updateImageSrcs() {
    const available_scales = [10, 13.333, 16.666, 20, 23.333, 26.666];
    const header = document.getElementsByTagName('cuf-header-home')[0];
    await until(() => !!header && header.fully_parsed);
    let remaining_height = window.innerHeight - header.offsetHeight;
    if (remaining_height < 1) {
      remaining_height = 1;
    }
    const ratio = (10 * window.innerWidth) / remaining_height;
    for (const [i, scale] of available_scales.entries()) {
      if (i < available_scales.length - 1 && ratio > scale) {
        continue;
      }
      if (this.last_scale_used === scale) {
        break;
      }
      const scale_invert = 10 / scale;
      this.wrapper.style.setProperty('--scale', scale_invert.toString());
      const display_scale = Math.floor(scale);
      for (const [painting_name, img] of this.img_map.entries()) {
        img.src = `/images/paintings/slider/${painting_name}_${display_scale}.jpg`;
      }
      break;
    }
  }
}

customElements.define('cuf-slider', CufSlider);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-slider': CufSlider;
  }
}
