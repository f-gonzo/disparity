import { localePrefix, type Locale } from "./locales";

export const publicSiteOrigin = "https://www.disparityproject.org";

export function getSiteOrigin(): string {
  const configured = process.env.SITE_URL;
  if (configured) return new URL(configured.startsWith("https://") || configured.startsWith("http://") ? configured : `https://${configured}`).origin;
  return publicSiteOrigin;
}

export function homePath(locale: Locale): string {
  return localePrefix(locale) || "/";
}

export function atlasPath(locale: Locale): string {
  return homePath(locale);
}

export function billionairesPath(locale: Locale): string {
  return localePrefix(locale) + '/billionaires';
}

export function housingPath(locale: Locale): string {
  return localePrefix(locale) + '/housing';
}

export function aboutPath(locale: Locale): string {
  return localePrefix(locale) + '/about';
}
