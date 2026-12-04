/** Returns mapping of client-side cookies */
export function clientCookies(): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const cookie of document.cookie.split(';')) {
    const entry = cookie.trimStart();
    const separator = entry.indexOf('=');
    if (entry.startsWith(COOKIE_PREFIX) && separator >= COOKIE_PREFIX.length) {
      cookies.set(
        entry.slice(COOKIE_PREFIX.length, separator),
        decodeURIComponent(entry.slice(separator + 1))
      );
    }
  }
  return cookies;
}

/** Returns specified cookie, or an empty string if it doesn't exist */
export function getCookie(cookie: string): string {
  return clientCookies().get(cookie) ?? '';
}

/** Clears the site's client-side cookies */
export function eraseAllCookies(): void {
  for (const name of clientCookies().keys()) {
    eraseCookie(name);
  }
}

/** Erases the specified cookie */
export function eraseCookie(name: string, domain?: string, path?: string): void {
  const domainAttribute = domain ? `; domain=${domain}` : '';
  document.cookie = `${COOKIE_PREFIX}${name}=; max-age=0; path=${path ?? '/'}${domainAttribute}`;
}
