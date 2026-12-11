import { PageSection } from '@core/components/page_content/page_content';
import { isSanitized, sanitizeHtml, setSafeHtml } from '@core/scripts/sanitize';

export interface EditorSection extends PageSection {
  open: boolean;
}

export interface CardHandlers {
  move: (index: number, delta: number) => void;
  toggle: (index: number) => void;
  remove: (index: number) => void;
  change: () => void;
}

function actionButton(text: string, onClick: () => void, disabled = false): HTMLButtonElement {
  const button = document.createElement('button');
  button.textContent = text;
  button.disabled = disabled;
  button.addEventListener('click', onClick);
  return button;
}

function titleInput(section: EditorSection, handlers: CardHandlers): HTMLInputElement {
  const input = document.createElement('input');
  input.value = section.title;
  input.placeholder = 'Section title (optional)';
  input.addEventListener('input', () => {
    section.title = input.value;
    handlers.change();
  });
  return input;
}

function levelSelect(section: EditorSection, handlers: CardHandlers): HTMLSelectElement {
  const select = document.createElement('select');
  select.append(new Option('Section', '2'), new Option('Subsection', '3'));
  select.value = String(section.level);
  select.addEventListener('change', () => {
    section.level = Number(select.value);
    handlers.change();
  });
  return select;
}

function buildHeader(
  section: EditorSection,
  index: number,
  count: number,
  handlers: CardHandlers
): HTMLDivElement {
  const header = document.createElement('div');
  header.classList.add('card-header');
  header.append(
    titleInput(section, handlers),
    levelSelect(section, handlers),
    actionButton('Up', () => handlers.move(index, -1), index === 0),
    actionButton('Down', () => handlers.move(index, 1), index === count - 1)
  );
  if (section.kind === 'special') {
    const badge = document.createElement('span');
    badge.classList.add('badge');
    badge.textContent = 'Special section: can be moved and renamed only';
    header.append(badge);
    return header;
  }
  header.append(
    actionButton(section.open ? 'Close' : 'Edit', () => handlers.toggle(index)),
    actionButton('Delete', () => handlers.remove(index))
  );
  return header;
}

function buildEditor(section: EditorSection, handlers: CardHandlers): HTMLDivElement {
  const textarea = document.createElement('textarea');
  textarea.rows = 14;
  textarea.value = section.html ?? '';
  const warning = document.createElement('div');
  warning.classList.add('warning');
  const preview = document.createElement('div');
  preview.classList.add('preview', 'section-content');
  const refresh = (): void => {
    setSafeHtml(preview, textarea.value);
    warning.replaceChildren();
    if (!isSanitized(textarea.value)) {
      const apply = actionButton('Apply cleaned version', () => {
        textarea.value = sanitizeHtml(textarea.value);
        section.html = textarea.value;
        refresh();
        handlers.change();
      });
      warning.append('Some tags or attributes will be removed when this is shown. ', apply);
    }
  };
  textarea.addEventListener('input', () => {
    section.html = textarea.value;
    refresh();
    handlers.change();
  });
  refresh();
  const editor = document.createElement('div');
  editor.classList.add('editor');
  editor.append(textarea, warning, preview);
  return editor;
}

export function buildCard(
  section: EditorSection,
  index: number,
  count: number,
  handlers: CardHandlers
): HTMLDivElement {
  const card = document.createElement('div');
  card.classList.add('card');
  card.append(buildHeader(section, index, count, handlers));
  if (section.open && section.kind === 'html') {
    card.append(buildEditor(section, handlers));
  }
  return card;
}
