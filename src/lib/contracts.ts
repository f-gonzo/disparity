import { formattingLocale, isLocale, type Locale } from './locales.ts';
import { territoryLabels } from './territory-labels.ts';
import { adultCopy } from './adult-labels.ts';

export type { Locale } from './locales.ts';

export type TerritoryCode = string;

export type Metric = 'top01' | 'top1';
export const DEFAULT_ATLAS_METRIC: Metric = 'top1';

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

export function metricLabel({ metric, locale }: { metric: Metric; locale: Locale }) {
  const percent = new Intl.NumberFormat(formattingLocale(locale), { style: 'percent', maximumFractionDigits: 1 }).format(richestFraction(metric));
  return 'Top ' + percent;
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

export function isTerritory(code: string): boolean {
  return territorySet.has(code);
}

export function territoryName(code: TerritoryCode, locale: Locale): string {
  return territoryLabels[locale][code] ?? code;
}

export function formatShare(value: number, locale: Locale): string {
  return new Intl.NumberFormat(formattingLocale(locale), {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

export function equivalentAdults(observation: WealthObservation | undefined, metric: Metric) {
  const percentile = observation?.equivalent?.[metric];
  return observation?.adults !== undefined && percentile !== undefined ? observation.adults * percentile / 100 : undefined;
}

const compactUnits: Partial<Record<Locale, [string, string, string]>> = {
  ga: ['míle', 'milliún', 'billiún'],
  is: ['þús.', 'millj.', 'ma.'],
  lb: ['Dausend', 'Milliounen', 'Milliarden'],
  mt: ['elf', 'miljun', 'biljun'],
};

export function formatAdultCount(count: number, locale: Locale, compactDisplay: 'short' | 'long' = 'short') {
  const units = compactUnits[locale];
  const maximumSignificantDigits = 3;
  const numberLocale = formattingLocale(locale);
  if (units) {
    const levels = [1e9, 1e6, 1e3];
    const index = levels.findIndex(level => Math.abs(count) >= level);
    const formatter = new Intl.NumberFormat(numberLocale, { maximumSignificantDigits });
    return index < 0 ? formatter.format(count) : formatter.format(count / levels[index]) + ' ' + units[2 - index];
  }
  return new Intl.NumberFormat(numberLocale, { notation: 'compact', compactDisplay, maximumSignificantDigits }).format(count);
}

export function approximateAdults(count: number, locale: Locale) {
  return adultCopy[locale].replace('{count}', formatAdultCount(count, locale));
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
  const pattern = /^1\.([a-z]{2})\.([a-zA-Z0-9_-]{1,48})\.([A-Z]{2})\.([A-Z]{2}|_)\.(\d{4})\.(top01|top1)$/;
  const parts = pattern.exec(id);
  if (!parts) return null;
  const [, locale, revision, territory, comparison, yearString, metric] = parts;
  if (!isLocale(locale)) return null;
  const year = Number(yearString);
  if (!isTerritory(territory) || (comparison !== '_' && !isTerritory(comparison))) return null;
  if (year < 1800 || year > 2100 || comparison === territory) return null;
  return {
    locale,
    revision,
    territory,
    comparison: comparison === '_' ? null : comparison,
    year,
    metric: metric as Metric,
  };
}
