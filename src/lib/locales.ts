export const languageNames = {
  en: 'English', bg: 'Български', cs: 'Čeština', da: 'Dansk', de: 'Deutsch', el: 'Ελληνικά',
  es: 'Español', et: 'Eesti', fi: 'Suomi', fr: 'Français', ga: 'Gaeilge', hr: 'Hrvatski',
  hu: 'Magyar', is: 'Íslenska', it: 'Italiano', lb: 'Lëtzebuergesch', lt: 'Lietuvių',
  lv: 'Latviešu', mt: 'Malti', nb: 'Norsk bokmål', nl: 'Nederlands', pl: 'Polski',
  pt: 'Português', ro: 'Română', sk: 'Slovenčina', sl: 'Slovenščina', sv: 'Svenska',
} as const;

export type Locale = keyof typeof languageNames;
export const locales = Object.keys(languageNames) as Locale[];

export function isLocale(value: string): value is Locale {
  return Object.hasOwn(languageNames, value);
}

export function localePrefix(locale: Locale) {
  return locale === 'en' ? '' : '/' + locale;
}

export function languageLinks(path: (locale: Locale) => string) {
  return Object.fromEntries(locales.map(locale => [locale, path(locale)])) as Record<Locale, string>;
}

export const territoryLanguages: Partial<Record<string, readonly Locale[]>> = {
  WO: ['en'], US: ['en'], CA: ['en', 'fr'], AT: ['de'], BE: ['nl', 'fr', 'de'], BG: ['bg'],
  HR: ['hr'], CY: ['el'], CZ: ['cs'], DK: ['da'], EE: ['et'], FI: ['fi', 'sv'], FR: ['fr'],
  DE: ['de'], GR: ['el'], HU: ['hu'], IE: ['en', 'ga'], IT: ['it'], LV: ['lv'], LT: ['lt'],
  LU: ['lb', 'fr', 'de'], MT: ['mt', 'en'], NL: ['nl'], PL: ['pl'], PT: ['pt'], RO: ['ro'],
  SK: ['sk'], SI: ['sl'], ES: ['es'], SE: ['sv'], GB: ['en'], CH: ['de', 'fr', 'it'],
  NO: ['nb'], IS: ['is'], AU: ['en'], NZ: ['en'],
};

const formattingLocales: Partial<Record<Locale, string>> = {
  ga: 'en-IE', is: 'de-DE', lb: 'de-LU', mt: 'en-GB',
};

export function formattingLocale(locale: Locale) {
  return formattingLocales[locale] ?? locale;
}
