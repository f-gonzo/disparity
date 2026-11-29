import { directoryProfilePath, directoryWorth, type BillionaireRow } from './billionaires';
import { formatShare, territoryName, type Locale } from './contracts';
import { archiveEquivalent, fortuneAmount, fortuneCount, fortuneDate, fortuneEdition, fortunePath, fortunePercent, wealthEquivalent, type FortuneView } from './fortunes';
import { metricLabel, shareCopy, type ShareReport } from './share-model';

export type Artwork = {
  locale: Locale;
  title: string;
  subject: string;
  number: string;
  caption: string;
  detail: string;
  fill: number;
  source: string;
  domain: string;
  quote: string;
  basis: string;
  population: boolean;
  estimated?: boolean;
  comparison?: { title: string; number: string };
  portrait?: { id: string; credit: string };
};

export function atlasArtwork(report: ShareReport): Artwork {
  const { state, primary, comparison, source, domain } = report;
  const { locale, year } = state;
  const it = locale === 'it';
  const copy = shareCopy(locale);
  const group = metricLabel(state);
  const population = primary.equivalent != null;
  const value = population ? primary.equivalent! / 100 : primary.share;
  const number = formatShare(value, locale);
  const caption = population ? copy.equivalent : copy.metric;
  const mark = (name: string, estimated: boolean) => estimated ? name + copy.estimateMarker : name;
  const note = primary.estimated || comparison?.estimated ? ' · ' + copy.estimateMarker + ' ' + copy.estimated : '';
  return {
    locale, title: primary.name, number, caption, domain, population, fill: value, estimated: primary.estimated,
    subject: population
      ? (it ? `Il patrimonio del ${group} vale quanto quello del` : `The ${group.toLowerCase()} hold as much net wealth as`)
      : group,
    detail: population
      ? (it ? `${group} · ${formatShare(primary.share, locale)} del patrimonio totale` : `${group} · ${formatShare(primary.share, locale)} of all net wealth`)
      : '',
    basis: String(year),
    source: `${source} · ${year}${note}`,
    quote: population
      ? (it ? `${primary.name}, ${year}. Il patrimonio del ${group} equivale a quello del ${number} degli adulti più poveri, messi insieme.`
        : `${primary.name}, ${year}. The ${group.toLowerCase()} hold as much net wealth as the poorest ${number} of adults combined.`)
      : `${primary.name}, ${year}. ${group} · ${number} · ${caption}.`,
    ...(comparison ? { comparison: { title: mark(comparison.name, comparison.estimated), number: population && comparison.equivalent == null ? '—' : formatShare(population ? comparison.equivalent! / 100 : comparison.share, locale) } } : {}),
  };
}

const archiveCredits: Record<string, string> = {
  zuckerberg: 'Anthony Quintano · CC BY 2.0',
  ellison: 'Oracle PR / Hartmann Studios · CC BY 2.0',
  arnault: 'Jérémy Barande / École polytechnique · CC BY-SA 2.0',
  buffett: 'U.S. International Trade Administration · Public domain',
  ballmer: 'Eric Garcetti · CC BY 2.0',
  gates: 'Simon Dawson / No. 10 Downing Street · CC BY 2.0',
};

export function archiveShareId(entry: BillionaireRow, locale: Locale, territory: string) {
  return `archive-2025.${locale}.${entry.id}.${territory}`;
}

export function archiveSharePath(id: string, locale: Locale, territory: string) {
  return directoryProfilePath(id, locale) + (territory === 'WO' ? '' : '?scope=' + territory);
}

export function archiveArtwork(entry: BillionaireRow, locale: Locale, territory: string, domain: string) {
  const result = archiveEquivalent(entry.millions, territory);
  if (!result) return null;
  const photo = fortuneEdition('2026-11').people.find(person => person.id === entry.portrait)?.photo;
  const credit = photo ? photo.author + ' · ' + photo.license : archiveCredits[entry.portrait];
  return personArtwork(result, locale, territory, domain, entry.name, directoryWorth(entry.millions, locale),
    'Gapminder 2025 · WID 2024 · CPI-U', locale === 'it' ? '2025 · USD costanti del 2021' : '2025 · constant 2021 USD',
    entry.portrait && credit ? { id: entry.portrait, credit } : undefined);
}

export function featuredArtwork(view: FortuneView, domain: string) {
  const edition = fortuneEdition(view.edition);
  const { person, locale, territory } = view;
  const result = wealthEquivalent(person.billions, territory, edition);
  if (!result) return null;
  return personArtwork(result, locale, territory, domain, person.name, fortuneAmount(person.billions, locale),
    `Forbes ${fortuneDate(locale, edition)} · WID ${edition.distribution.year}`, 'USD',
    { id: person.id, credit: person.photo.author + ' · ' + person.photo.license });
}

function personArtwork(result: NonNullable<ReturnType<typeof wealthEquivalent>>, locale: Locale, territory: string,
  domain: string, title: string, worth: string, source: string, basis: string, portrait?: Artwork['portrait']): Artwork {
  const it = locale === 'it';
  const scope = territoryName(territory, locale);
  const number = fortunePercent(result.percentile, locale);
  const subject = it ? 'Un patrimonio pari a quello del' : 'As much net wealth as';
  const caption = result.exceedsTotal
    ? (it ? 'Supera il patrimonio di tutti gli adulti' : 'More wealth than all adults combined')
    : (it ? 'Degli adulti più poveri, messi insieme' : 'Of the poorest adults, combined');
  const count = fortuneCount(result.count, locale);
  const detail = result.exceedsTotal ? scope : `${scope} · ${it ? `circa ${count} di adulti` : `about ${count} adults`}`;
  const quote = result.exceedsTotal
    ? (it ? `${title} ha più ricchezza netta di tutti gli adulti messi insieme. ${scope} · ${worth}.`
      : `${title} has more net wealth than all adults combined. ${scope} · ${worth}.`)
    : (it ? `${title} ha un patrimonio di ${worth}, quanto il ${number} degli adulti più poveri messi insieme. ${scope}.`
      : `${title} is worth ${worth}, as much as the poorest ${number} of adults combined. ${scope}.`);
  return {
    locale, domain, title, number, caption, detail, quote, source, portrait, population: true, fill: result.percentile / 100,
    subject: result.exceedsTotal ? (it ? 'Più del patrimonio netto del' : 'More than the combined net wealth of') : subject,
    basis: worth + ' · ' + basis,
  };
}

export function fortuneShareId(view: FortuneView) {
  return fortunePath(view).slice(3);
}
