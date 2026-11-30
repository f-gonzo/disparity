import { localePrefix, type Locale } from "./locales";

export function getSiteOrigin(): string {
  const configured = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (configured) return new URL(configured.startsWith("https://") || configured.startsWith("http://") ? configured : `https://${configured}`).origin;
  return "http://localhost:3000";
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

export function aboutPath(locale: Locale): string {
  return localePrefix(locale) + '/about';
}
