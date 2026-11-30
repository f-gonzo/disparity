import { notFound } from 'next/navigation';
import { isLocale, locales } from './locales';

export type LocalePage = { params: Promise<{ locale: string }> };

export async function localeFrom(params: LocalePage['params']) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

export function localizedPaths() {
  return locales.filter(locale => locale !== 'en' && locale !== 'it').map(locale => ({ locale }));
}
