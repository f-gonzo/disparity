import { type Locale } from './locales';
import { translator } from './translate';
import bundled from './messages/translations.json';

const dictionaries: Partial<Record<Locale, Record<string, string>>> = bundled;

export function messages(locale: Locale) {
  return dictionaries[locale] ?? {};
}

export function getTranslator(locale: Locale) {
  return translator(messages(locale), locale === 'it');
}
