import { formatAdultCount } from './contracts';
import { formattingLocale, isLocale } from './locales';
import curve from '../../data/wealth/equivalence-2024.json';
import type { Locale } from './contracts';

const commons = 'https://commons.wikimedia.org/wiki/File:';

const november2026 = {
  edition: '2026-11' as const,
  date: '2026-11-01',
  source: 'https://www.forbes.com.au/news/billionaires/top-10-richest-people-in-world/',
  distribution: curve,
  people: [
    { id: 'musk', name: 'Elon Musk', company: 'Tesla / SpaceX', billions: 869, change: -68,
      photo: { author: 'Trevor Cokley / U.S. Air Force', license: 'Public domain', url: commons + 'Elon_Musk_April_2022.jpg' } },
    { id: 'bezos', name: 'Jeff Bezos', company: 'Amazon', billions: 361, change: -8,
      photo: { author: 'Adrian Cadiz / U.S. Department of Defense', license: 'Public domain', url: commons + 'Jeff_Bezos_2016_(cropped).jpg' } },
    { id: 'page', name: 'Larry Page', company: 'Alphabet', billions: 233, change: -53,
      photo: { author: 'Stansfield PL', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        url: commons + 'Larry_Page_in_the_European_Parliament,_17.06.2009_(cropped).jpg' } },
    { id: 'dell', name: 'Michael Dell', company: 'Dell Technologies', billions: 229, change: -40,
      photo: { author: 'Village Global', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
        url: commons + 'Michael_Dell_(52548152888)_(cropped).jpg' } },
    { id: 'brin', name: 'Sergey Brin', company: 'Alphabet', billions: 214, change: -49,
      photo: { author: 'Steve Jurvetson', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
        url: commons + 'Sergey_Brin_Ted_2010_(cropped).jpg' } },
  ],
};

const editions = { [november2026.edition]: november2026 };
export const FORTUNES = november2026;
type EditionId = keyof typeof editions;
type Edition = (typeof editions)[EditionId];
type Series = { adults: number; usd: number[] };

export type Fortune = Edition['people'][number];
export type FortuneView = { edition: EditionId; person: Fortune; territory: string; locale: Locale };

export function fortuneEdition(id: EditionId) {
  return editions[id];
}

export function hasFortuneTerritory(code: string, edition: Edition = FORTUNES) {
  return Object.hasOwn(edition.distribution.series, code);
}

export function wealthEquivalent(billions: number, code: string, edition: Edition = FORTUNES) {
  if (!hasFortuneTerritory(code, edition) || billions <= 0 || !Number.isFinite(billions)) return null;
  const target = billions * 1e9;
  const { series, percentiles } = edition.distribution;
  const { adults, usd } = (series as Record<string, Series>)[code];
  let cumulative = 0;

  for (const [index, average] of usd.entries()) {
    const lower = percentiles[index];
    const upper = percentiles[index + 1];
    const groupWealth = (upper - lower) / 100 * adults * average;
    if (groupWealth > 0 && cumulative + groupWealth >= target) {
      const percentile = lower + (upper - lower) * (target - cumulative) / groupWealth;
      return { count: adults * percentile / 100, percentile, lower, upper, exceedsTotal: false };
    }
    cumulative += groupWealth;
  }
  return { count: adults, percentile: 100, lower: 100, upper: 100, exceedsTotal: true };
}

export function fortuneDate(locale: Locale, edition: Edition = FORTUNES) {
  if (formattingLocale(locale) !== locale) return edition.date.slice(0, 10);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(edition.date));
}

export function fortuneAmount(billions: number, locale: Locale) {
  if (locale === 'it') return `$${billions} mld`;
  if (locale === 'en') return `$${billions}B`;
  if (formattingLocale(locale) !== locale) return 'USD ' + formatAdultCount(billions * 1e9, locale);
  return new Intl.NumberFormat(formattingLocale(locale), { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol',
    notation: 'compact', maximumSignificantDigits: 4 }).format(billions * 1e9);
}

export function fortuneCount(count: number, locale: Locale) {
  const options = { maximumSignificantDigits: 3 };
  if (locale === 'it' && count >= 1e9) return new Intl.NumberFormat(locale, options).format(count / 1e9) + ' miliardi';
  if (locale === 'it' && count >= 1e6) return new Intl.NumberFormat(locale, options).format(count / 1e6) + ' milioni';
  return formatAdultCount(count, locale, 'long');
}

export function fortunePercent(percentile: number, locale: Locale) {
  const decimals = percentile > 99.9 && percentile < 100 ? 3 : 1;
  return new Intl.NumberFormat(formattingLocale(locale), { maximumFractionDigits: decimals }).format(percentile) + '%';
}

export function archiveEquivalent(millions: number, territory: string) {
  // Annual US CPI-U averages convert Gapminder's 2021 dollars to the WID curve's 2024 dollars.
  return wealthEquivalent(millions / 1000 * (313.689 / 270.970), territory);
}

export function fortunePath({ edition, person, territory, locale }: FortuneView) {
  return `/p/${edition}.${locale}.${person.id}.${territory}`;
}

export function resolveFortune(id: string): FortuneView | null {
  const [key, locale, slug, territory, ...extra] = id.split('.');
  if (extra.length || (!isLocale(locale)) || !Object.hasOwn(editions, key)) return null;
  const edition = key as EditionId;
  const snapshot = fortuneEdition(edition);
  if (!hasFortuneTerritory(territory, snapshot)) return null;
  const person = snapshot.people.find(candidate => candidate.id === slug);
  return person ? { edition, person, territory, locale } : null;
}
