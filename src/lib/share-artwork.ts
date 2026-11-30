import { directoryProfilePath, directoryWorth, type BillionaireRow } from './billionaires';
import { approximateAdults, formatAdultCount, formatShare, richestFraction, territoryName, type Locale, type WealthSnapshot } from './contracts';
import { archiveEquivalent, fortuneAmount, fortuneDate, fortuneEdition, fortunePath, fortunePercent, wealthEquivalent, type FortuneView } from './fortunes';
import { mapThresholds } from './geography';
import { metricLabel, shareCopy, type ShareReport } from './share-model';

export type ArtworkSeries =
  | { kind: 'bars'; rows: { label: string; value: number; amount: string; note?: string }[] }
  | { kind: 'timeline'; points: { year: number; value: number }[] }
  | { kind: 'notes'; lines: string[] };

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
  counts?: { rich: number; poor: number };
  map?: { values: Record<string, number>; stops: number[]; label: string };
  benchmark?: { label: string; fraction: number; relation?: '>' };
  comparison?: { title: string; number: string; people?: string };
  territory?: string;
  series?: ArtworkSeries;
  portrait?: { id: string; credit: string };
};

export function atlasArtwork(report: ShareReport, snapshot?: WealthSnapshot): Artwork {
  const { state, primary, comparison, source, domain } = report;
  const { locale, year } = state;
  const it = locale === 'it';
  const copy = shareCopy(locale);
  const group = metricLabel(state);
  const population = primary.equivalent != null;
  const value = population ? primary.equivalent! / 100 : primary.share;
  const number = formatShare(value, locale);
  const caption = population ? (it ? 'degli adulti più poveri, messi insieme' : 'of the poorest adults, combined') : copy.metric;
  const people = primary.people !== undefined ? approximateAdults(primary.people, locale) : '';
  const overlap = population && value > (state.metric === 'top01' ? .999 : .99);
  const richest = primary.richest === undefined ? undefined : formatAdultCount(primary.richest, locale);
  const detail = [people, richest && population ? (it ? `top: ≈ ${richest} adulti` : `richest group: ≈ ${richest} adults`) : '', overlap ? (it ? 'Fasce sovrapposte' : 'Groups overlap') : ''].filter(Boolean).join(' · ');
  const mark = (name: string, estimated: boolean) => estimated ? name + copy.estimateMarker : name;
  const note = primary.estimated || comparison?.estimated ? ' · ' + copy.estimateMarker + ' ' + copy.estimated : '';
  const map = snapshot ? Object.fromEntries(Object.entries(snapshot.territories).flatMap(([code, rows]) => {
    const observation = rows.find(row => row.year === year);
    const amount = population ? observation?.equivalent?.[state.metric] : (observation?.[state.metric] ?? NaN) * 100;
    return amount != null && Number.isFinite(amount) ? [[code, amount]] : [];
  })) : { [state.territory]: value * 100 };
  return {
    locale, title: primary.name, territory: state.territory, number, caption, domain, population, fill: value, estimated: primary.estimated,
    subject: population
      ? (it ? `Il ${group} ha la stessa ricchezza del` : `The richest ${group.split(' ')[1]} have as much net wealth as`)
      : group,
    detail,
    counts: population && primary.people != null && primary.richest != null ? { rich: primary.richest, poor: primary.people } : undefined,
    map: { values: map, stops: mapThresholds(state.metric, population),
      label: population ? (it ? '% degli adulti più poveri' : '% of poorest adults') : (it ? 'Quota di patrimonio netto' : 'Share of net wealth') },
    benchmark: population ? { label: group, fraction: richestFraction(state.metric) } : undefined,
    basis: String(year),
    source: `${source} · ${year}${note}`,
    quote: population
      ? (it ? `${primary.name}, ${year}. Il patrimonio del ${group} equivale a quello del ${number} degli adulti più poveri, messi insieme${people ? ` (${people})` : ''}.`
        : `${primary.name}, ${year}. The ${group.toLowerCase()} hold as much net wealth as the poorest ${number} of adults combined${people ? ` (${people})` : ''}.`)
      : `${primary.name}, ${year}. ${group} · ${number} · ${caption}.`,
    ...(comparison ? { comparison: {
      title: mark(comparison.name, comparison.estimated),
      number: population && comparison.equivalent == null ? '—' : formatShare(population ? comparison.equivalent! / 100 : comparison.share, locale),
      people: population && comparison.people !== undefined ? approximateAdults(comparison.people, locale) : undefined,
    } } : {}),
  };
}

export function archiveShareId(entry: BillionaireRow, locale: Locale, territory: string) {
  return `archive-2025.${locale}.${entry.id}.${territory}`;
}

export function archiveSharePath(id: string, locale: Locale, territory: string) {
  return directoryProfilePath(id, locale) + (territory === 'WO' ? '' : '?scope=' + territory);
}

export function archiveArtwork(entry: BillionaireRow, locale: Locale, territory: string, domain: string) {
  const result = archiveEquivalent(entry.millions, territory);
  if (!result) return null;
  const credit = entry.photo ? entry.photo.author + ' · ' + entry.photo.license : undefined;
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
  const subject = it ? 'Un patrimonio pari a quello del' : 'One fortune matches the net wealth of';
  const caption = result.exceedsTotal
    ? (it ? 'degli adulti del territorio, messi insieme' : 'of adults in this territory, combined')
    : (it ? 'Degli adulti più poveri, messi insieme' : 'Of the poorest adults, combined');
  const people = approximateAdults(result.count, locale);
  const detail = `${people} · ${scope}`;
  const quote = result.exceedsTotal
    ? (it ? `${title} ha più ricchezza netta di tutti gli adulti messi insieme (${people}). ${scope} · ${worth}.`
      : `${title} has more net wealth than all adults combined (${people}). ${scope} · ${worth}.`)
    : (it ? `${title} ha un patrimonio di ${worth}, quanto il ${number} degli adulti più poveri messi insieme (${people}). ${scope}.`
      : `${title} is worth ${worth}, as much as the poorest ${number} of adults combined (${people}). ${scope}.`);
  return {
    locale, domain, title, territory, number, caption, detail, quote, source, portrait, population: true, fill: result.percentile / 100,
    subject: result.exceedsTotal ? (it ? 'Più del patrimonio netto del' : 'More than the combined net wealth of') : subject,
    counts: { rich: 1, poor: result.count },
    map: { values: { [territory]: result.percentile }, stops: [20, 40, 60, 80],
      label: territory === 'WO' ? (it ? 'Confronto mondiale' : 'Worldwide comparison') : (it ? '% degli adulti più poveri' : '% of poorest adults') },
    benchmark: {
      label: it ? '1 persona' : '1 person',
      fraction: result.percentile / (result.count * 100),
      ...(result.exceedsTotal ? { relation: '>' } : {}),
    },
    basis: worth + ' · ' + basis,
  };
}

export function fortuneShareId(view: FortuneView) {
  return fortunePath(view).slice(3);
}
