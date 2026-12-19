export type NavLink = string | { label: string; path: string };
export type NavGroup = { label: string; links: NavLink[] };
export type NavItem = string | NavGroup;
export type HeaderAction = 'search' | 'login' | 'register' | 'donate';

export interface Design {
  id: string;
  label: string;
  nav: NavItem[];
  actions: HeaderAction[];
  tagline?: string;
}

const library: NavGroup = {
  label: 'Library',
  links: [
    'articles_opinions',
    'priests',
    'parishes',
    'faithful',
    'religious',
    'position_papers',
    'videos',
  ],
};

const about_links: NavLink[] = [
  { label: 'What Is Canon Law?', path: 'about#a-wicl' },
  { label: 'Who We Are', path: 'about#a-who' },
  { label: 'Our Story', path: 'about#a-story' },
  { label: 'Our Team', path: 'about#a-team' },
];

const ai_design: Design = {
  id: 'ai',
  label: 'AI',
  tagline: 'To Defend Catholic Truth and Uphold Catholic Rights',
  nav: [
    'home',
    { label: 'About', links: about_links },
    'christifidelis',
    { ...library, label: 'Resources' },
    'contact',
    'donate',
  ],
  actions: ['search', 'login', 'register'],
};

export const designs: Design[] = [ai_design];

const storage_key = 'sjf_design';

export function currentDesign(): Design {
  const stored = DEV
    ? (new URLSearchParams(location.search).get('design') ?? localStorage.getItem(storage_key))
    : null;
  return designs.find((design) => design.id === stored) ?? designs[0];
}

export function selectDesign(id: string): void {
  localStorage.setItem(storage_key, id);
  location.reload();
}
