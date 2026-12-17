import { currentDesign } from './designs';

export function initializeDesign(): void {
  document.body.dataset.design = currentDesign().id;
}
