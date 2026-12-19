/** Converts page url to readable title */
export function pageToName(page: string): string {
  switch (page) {
    case 'home':
      return 'Home';
    case 'about':
      return 'About Us';
    case 'christifidelis':
      return 'Christifidelis';
    case 'articles_opinions':
      return 'Articles, Opinions';
    case 'priests':
      return 'For Priests';
    case 'parishes':
      return 'For Parishes';
    case 'faithful':
      return 'For the Faithful';
    case 'religious':
      return 'For Religious';
    case 'position_papers':
      return 'Position Papers';
    case 'videos':
      return 'Videos';
    case 'news':
      return 'News';
    case 'contact':
      return 'Contact';
    case 'donate':
      return 'Donate';
    case 'login':
      return 'Log In';
    case 'login/reset_password':
      return 'Reset Password';
    case 'profile':
      return 'Profile';
    case 'register':
      return 'Create Account';
    default:
      console.error(`Uknown page: ${page}`);
      return '';
  }
}

/** Returns title text based on current environment */
export function titleText(): string {
  if (DEV) {
    return '|-SJF DEVELOPMENT SITE-|';
  } else if (STAGING) {
    return '|---SJF STAGING SITE---|';
  } else {
    return 'The St. Joseph Foundation';
  }
}

/** Returns mission statement text shown in the banner */
export function missionText(): string {
  return 'Assisting the Faithful in the vindication of their rights under Canon Law.';
}

/**
 * Navigation label for a page, as a main line and an optional second line. Three pages carry a
 * second line in the nav bar but keep their full name as the page title (see pageToName).
 */
export function navLabel(page: string): [string, string] {
  switch (page) {
    case 'christifidelis':
      return ['Christifidelis', 'Newsletter'];
    case 'articles_opinions':
      return ['Articles, Opinions', 'and References'];
    default:
      return [pageToName(page), ''];
  }
}
