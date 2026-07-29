/** A single admin-editable content area; a page may have one section (covering everything but
 * the header) or several. The section id must match the id used in that page's markup. */
export interface EditablePageSection {
  page: string;
  id: string;
  /** Only needed to tell apart multiple sections on the same page; the page name is shown otherwise */
  label?: string;
}

/** SJF pages and their editable sections; each page's actual markup must contain a matching id */
export const page_sections: EditablePageSection[] = [
  { page: 'home', id: 'home-content' },
  { page: 'about', id: 'about-content' },
  { page: 'christifidelis', id: 'christifidelis-content' },
  { page: 'articles_opinions', id: 'articles-opinions-content' },
  { page: 'priests', id: 'priests-content' },
  { page: 'parishes', id: 'parishes-content' },
  { page: 'news', id: 'news-content', label: 'Main' },
  { page: 'news', id: 'news-sidebar', label: 'Sidebar' },
  { page: 'contact', id: 'contact-content' },
];
