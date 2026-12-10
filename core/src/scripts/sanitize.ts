const ALLOWED_TAGS = new Set([
  'A',
  'B',
  'BLOCKQUOTE',
  'BR',
  'CODE',
  'DIV',
  'EM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HR',
  'I',
  'IMG',
  'LI',
  'OL',
  'P',
  'PRE',
  'S',
  'SMALL',
  'SPAN',
  'STRONG',
  'SUB',
  'SUP',
  'TABLE',
  'TBODY',
  'TD',
  'TH',
  'THEAD',
  'TR',
  'U',
  'UL',
]);

const DROPPED_WITH_CONTENT = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'SVG',
  'MATH',
  'TEMPLATE',
  'NOSCRIPT',
  'FORM',
  'TEXTAREA',
  'SELECT',
  'BUTTON',
  'TITLE',
  'HEAD',
  'APPLET',
  'FRAMESET',
  'AUDIO',
  'VIDEO',
]);

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  A: ['href', 'title'],
  IMG: ['src', 'alt', 'title'],
  TD: ['colspan', 'rowspan'],
  TH: ['colspan', 'rowspan'],
};

const URL_ATTRIBUTES = new Set(['href', 'src']);
const SAFE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

interface CleanState {
  changed: boolean;
  doc: Document;
}

/** Whether a url is relative or uses an allowed scheme */
export function safeUrl(value: string): boolean {
  const compact = [...value].filter((c) => c.charCodeAt(0) > 32).join('');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact)?.[1];
  return scheme === undefined || SAFE_SCHEMES.has(scheme.toLowerCase());
}

function cleanAttributes(from: Element, to: Element, state: CleanState): void {
  const allowed = ALLOWED_ATTRIBUTES[from.tagName.toUpperCase()] ?? [];
  for (const attr of from.attributes) {
    const name = attr.name.toLowerCase();
    if (allowed.includes(name) && (!URL_ATTRIBUTES.has(name) || safeUrl(attr.value))) {
      to.setAttribute(name, attr.value);
    } else {
      state.changed = true;
    }
  }
}

function cleanChildren(from: Node, state: CleanState): Node[] {
  return [...from.childNodes].flatMap((child) => cleanNode(child, state));
}

function cleanNode(node: Node, state: CleanState): Node[] {
  if (node.nodeType === Node.TEXT_NODE) {
    return [state.doc.createTextNode(node.textContent ?? '')];
  }
  const tag = node instanceof Element ? node.tagName.toUpperCase() : '';
  if (!(node instanceof Element) || DROPPED_WITH_CONTENT.has(tag)) {
    state.changed = true;
    return [];
  }
  const children = cleanChildren(node, state);
  if (!ALLOWED_TAGS.has(tag)) {
    state.changed = true;
    return children;
  }
  const clean = state.doc.createElement(tag.toLowerCase());
  cleanAttributes(node, clean, state);
  clean.append(...children);
  return [clean];
}

function runSanitizer(html: string): { nodes: Node[]; changed: boolean } {
  const state: CleanState = {
    changed: false,
    doc: document.implementation.createHTMLDocument(''),
  };
  const parsed = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}`, 'text/html');
  const cut_off_tag = /<[a-zA-Z/!?][^>]*$/.test(html);
  return { nodes: cleanChildren(parsed.body, state), changed: state.changed || cut_off_tag };
}

/** Returns html unchanged when it is already clean, else a copy without disallowed content */
export function sanitizeHtml(html: string): string {
  const { nodes, changed } = runSanitizer(html);
  if (!changed) {
    return html;
  }
  const container = document.implementation.createHTMLDocument('').createElement('div');
  container.append(...nodes);
  return container.innerHTML;
}

/** Whether sanitizing html would change it */
export function isSanitized(html: string): boolean {
  return !runSanitizer(html).changed;
}

/** Replaces the element content with sanitized html */
export function setSafeHtml(el: HTMLElement, html: string): void {
  el.replaceChildren(...runSanitizer(html).nodes);
}
