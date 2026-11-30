import { wealthClaim } from './translate';
import { getTranslator } from "./translations";
import { directoryWorth, type BillionaireRow } from './billionaires';
import { approximateAdults, formatAdultCount, formatShare, richestFraction, territoryName, type Locale, type WealthSnapshot } from './contracts';
import { archiveEquivalent, fortuneAmount, fortuneDate, fortuneEdition, fortunePercent, wealthEquivalent, type FortuneView } from './fortunes';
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
  labels?: Record<string, string>;
};

export function atlasArtwork(report: ShareReport, snapshot?: WealthSnapshot): Artwork {
  const { state, primary, comparison, source, domain } = report;
  const { locale, year } = state;
  const t = getTranslator(locale);
  const copy = shareCopy(locale);
  const group = metricLabel(state);
  const population = primary.equivalent != null;
  const value = population ? primary.equivalent! / 100 : primary.share;
  const number = formatShare(value, locale);
  const [headline, ending] = wealthClaim(t, group.toLocaleLowerCase(locale), '\u0000').split('\u0000');
  const caption = population ? ending?.trim().replace(/\.$/, '') ?? '' : copy.metric;
  const people = primary.people !== undefined ? approximateAdults(primary.people, locale) : '';
  const overlap = population && value > (state.metric === 'top01' ? .999 : .99);
  const richest = primary.richest === undefined ? undefined : formatAdultCount(primary.richest, locale);
  const detail = [people, richest && population ? (t("richest group: ≈ {arg1} adults", "top: ≈ {arg1} adulti", { arg1: richest })) : '', overlap ? (t("Groups overlap", "Fasce sovrapposte")) : ''].filter(Boolean).join(' · ');
  const mark = (name: string, estimated: boolean) => estimated ? name + copy.estimateMarker : name;
  const note = primary.estimated || comparison?.estimated ? ' · ' + copy.estimateMarker + ' ' + copy.estimated : '';
  const map = snapshot ? Object.fromEntries(Object.entries(snapshot.territories).flatMap(([code, rows]) => {
    const observation = rows.find(row => row.year === year);
    const amount = population ? observation?.equivalent?.[state.metric] : (observation?.[state.metric] ?? NaN) * 100;
    return amount != null && Number.isFinite(amount) ? [[code, amount]] : [];
  })) : { [state.territory]: value * 100 };
  return {
    locale, title: primary.name, territory: state.territory, number, caption, domain, population, fill: value, estimated: primary.estimated,
    subject: population ? headline.trim() : group,
    detail,
    counts: population && primary.people != null && primary.richest != null ? { rich: primary.richest, poor: primary.people } : undefined,
    map: { values: map, stops: mapThresholds(state.metric, population),
      label: population ? (t("% of poorest adults", "% degli adulti più poveri")) : (t("Share of net wealth", "Quota di patrimonio netto")) },
    benchmark: population ? { label: group, fraction: richestFraction(state.metric) } : undefined,
    basis: '',
    source: `${source} · ${year}${note}`,
    quote: population
      ? [primary.name + '.', wealthClaim(t, group.toLocaleLowerCase(locale), number), people ? '(' + people + ')' : ''].filter(Boolean).join(' ')
      : `${primary.name} · ${group} · ${number} · ${caption}.`,
    ...(comparison ? { comparison: {
      title: mark(comparison.name, comparison.estimated),
      number: population && comparison.equivalent == null ? '—' : formatShare(population ? comparison.equivalent! / 100 : comparison.share, locale),
      people: population && comparison.people !== undefined ? approximateAdults(comparison.people, locale) : undefined,
    } } : {}),
  };
}

export function archiveArtwork(entry: BillionaireRow, locale: Locale, territory: string, domain: string) {
  const t = getTranslator(locale);
  const result = archiveEquivalent(entry.millions, territory);
  if (!result) return null;
  const credit = entry.photo ? entry.photo.author + ' · ' + entry.photo.license : undefined;
  return personArtwork(result, locale, territory, domain, entry.name, directoryWorth(entry.millions, locale),
    'Gapminder 2025 · WID 2024 · CPI-U', t("2025 · constant 2021 USD", "2025 · USD costanti del 2021"),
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
  const t = getTranslator(locale);
  const scope = territoryName(territory, locale);
  const number = fortunePercent(result.percentile, locale);
  const subject = t("One fortune matches the net wealth of", "Un patrimonio pari a quello del");
  const caption = result.exceedsTotal
    ? (t("of adults in this territory, combined", "degli adulti del territorio, messi insieme"))
    : (t("Of the poorest adults, combined", "Degli adulti più poveri, messi insieme"));
  const people = approximateAdults(result.count, locale);
  const detail = `${people} · ${scope}`;
  const claim = result.exceedsTotal
    ? t("More than the combined net wealth of all adults", "Supera il patrimonio complessivo di tutti gli adulti")
    : t("As much net wealth as the poorest {percent} of adults combined", "Lo stesso patrimonio netto del {percent} degli adulti più poveri, insieme", { percent: number });
  const quote = `${title} · ${worth}. ${claim} (${people}) · ${scope}.`;
  return {
    locale, domain, title, territory, number, caption, detail, quote, source, portrait, population: true, fill: result.percentile / 100,
    subject: result.exceedsTotal ? (t("More than the combined net wealth of", "Più del patrimonio netto del")) : subject,
    counts: { rich: 1, poor: result.count },
    map: { values: { [territory]: result.percentile }, stops: [20, 40, 60, 80],
      label: territory === 'WO' ? (t("Worldwide comparison", "Confronto mondiale")) : (t("% of poorest adults", "% degli adulti più poveri")) },
    benchmark: {
      label: t("1 person", "1 persona"),
      fraction: result.percentile / (result.count * 100),
      ...(result.exceedsTotal ? { relation: '>' } : {}),
    },
    basis: worth + ' · ' + basis,
  };
}
