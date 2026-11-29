export type TerritoryCode = string;
export type Locale = 'en' | 'it';
export type Metric = 'top01' | 'top1';

export const TERRITORIES = [
  'WO', 'US', 'CA', 'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE',
  'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK',
  'SI', 'ES', 'SE', 'GB', 'CH', 'NO', 'IS', 'AU', 'NZ',
] as const;

export const ATLAS_TOPICS = ['billionaires', 'ranking', 'breakdown', 'timeline', 'methodology', 'filings'] as const;
export type AtlasTopic = typeof ATLAS_TOPICS[number];

export function richestFraction(metric: Metric) {
  return metric === 'top01' ? .001 : .01;
}

export interface WealthObservation {
  year: number;
  top01: number | null;
  top1: number | null;
  top10: number | null;
  bottom50: number | null;
  estimated?: boolean;
  adults?: number;
  equivalent?: Partial<Record<Metric, number>>;
}

export interface WealthSnapshot {
  revision: string;
  source: { name: string; url: string; checkedAt: string };
  territories: Record<string, WealthObservation[]>;
}

export interface ReportState {
  locale: Locale;
  revision: string;
  territory: TerritoryCode;
  comparison: TerritoryCode | null;
  year: number;
  metric: Metric;
}

export interface Filing {
  id: string;
  company: string;
  person: string | null;
  action: string | null;
  shares: number | null;
  date: string;
  url: string;
}

export interface FilingsResponse {
  checkedAt: string | null;
  status: 'current' | 'stale' | 'unavailable';
  items: Filing[];
}

const territorySet = new Set<string>(TERRITORIES);
const displayNames = {
  en: new Intl.DisplayNames('en', { type: 'region' }),
  it: new Intl.DisplayNames('it', { type: 'region' }),
};

export function isTerritory(code: string): boolean {
  return territorySet.has(code);
}

export function territoryName(code: TerritoryCode, locale: Locale): string {
  if (code === 'WO') return locale === 'it' ? 'Mondo' : 'World';
  if (!isTerritory(code)) return code;
  return displayNames[locale].of(code) ?? code;
}

export function formatShare(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

export function equivalentAdults(observation: WealthObservation | undefined, metric: Metric) {
  const percentile = observation?.equivalent?.[metric];
  return observation?.adults !== undefined && percentile !== undefined ? observation.adults * percentile / 100 : undefined;
}

export function formatAdultCount(count: number, locale: Locale) {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 }).format(count);
}

export function approximateAdults(count: number, locale: Locale) {
  return (locale === 'it' ? 'circa ' : 'about ') + formatAdultCount(count, locale) + (locale === 'it' ? ' adulti' : ' adults');
}

export const BRACKETS = ['top01', 'next09', 'next9', 'middle40', 'bottom50'] as const;
export type Bracket = (typeof BRACKETS)[number];

export function wealthBrackets(observation: WealthObservation): Record<Bracket, number | null> {
  const { top01, top1, top10, bottom50 } = observation;
  return {
    top01,
    next09: top1 === null || top01 === null ? null : top1 - top01,
    next9: top10 === null || top1 === null ? null : top10 - top1,
    middle40: top10 === null || bottom50 === null ? null : 1 - top10 - bottom50,
    bottom50,
  };
}

export function createReportId(state: ReportState, topic?: AtlasTopic): string {
  return [
    '1', state.locale, state.revision, state.territory, state.comparison ?? '_',
    state.year, state.metric,
  ].join('.') + (topic ? '~' + topic : '');
}

export function splitAtlasId(id: string) {
  const [reportId, suffix, extra] = id.split('~');
  const topic = ATLAS_TOPICS.find(value => value === suffix);
  return extra === undefined && (suffix === undefined || topic) ? { reportId, topic } : null;
}

export function parseReportId(id: string): ReportState | null {
  const pattern = /^1\.(en|it)\.([a-zA-Z0-9_-]{1,48})\.([A-Z]{2})\.([A-Z]{2}|_)\.(\d{4})\.(top01|top1)$/;
  const parts = pattern.exec(id);
  if (!parts) return null;
  const [, locale, revision, territory, comparison, yearString, metric] = parts;
  const year = Number(yearString);
  if (!isTerritory(territory) || (comparison !== '_' && !isTerritory(comparison))) return null;
  if (year < 1800 || year > 2100 || comparison === territory) return null;
  return {
    locale: locale as Locale,
    revision,
    territory,
    comparison: comparison === '_' ? null : comparison,
    year,
    metric: metric as Metric,
  };
}
