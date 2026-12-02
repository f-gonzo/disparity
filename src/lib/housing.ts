import snapshot from '../../data/housing/affordability.json' with { type: 'json' };

export type HousingMetric = 'rent' | 'purchase';
export type HousingRow = { year: number; annualWage: number; rent?: number; purchase?: number };
type HousingCountry = { currency: string; purchaseReference?: boolean; years: HousingRow[] };

export const housingData: Record<string, HousingCountry> = snapshot;
export const housingCountries = Object.keys(housingData);
export const housingYears = [...new Set(Object.values(housingData).flatMap(({ years }) => years.map(row => row.year)))].sort((a, b) => a - b);
export const latestHousingYear = housingYears.at(-1)!;
export const housingThresholds = { rent: [20, 30, 40, 50], purchase: [4, 5, 6, 8] };

export function usesHousingPurchaseReference(country: string, metric: HousingMetric) {
  return metric === 'purchase' && housingData[country]?.purchaseReference === true;
}

export function housingCountry(value: unknown, fallback = 'IT') {
  return typeof value === 'string' && Object.hasOwn(housingData, value) ? value : fallback;
}

export function housingYear(value: unknown) {
  const year = typeof value === 'string' && /^\d{4}$/.test(value) ? Number(value) : value;
  return typeof year === 'number' && housingYears.includes(year) ? year : latestHousingYear;
}

export function housingAmount(country: string, year: number, metric: HousingMetric) {
  return housingData[country]?.years.find(row => row.year === year)?.[metric];
}

export function housingRatio(row: HousingRow | undefined, metric: HousingMetric) {
  const amount = row?.[metric];
  if (amount === undefined || !row || row.annualWage <= 0) return undefined;
  return amount / row.annualWage * (metric === 'rent' ? 1200 : 1);
}

export function housingRatioAt(country: string, year: number, metric: HousingMetric) {
  return housingRatio(housingData[country]?.years.find(row => row.year === year), metric);
}

export function housingChange(country: string, year: number, metric: HousingMetric, baseline = year - 10) {
  const amount = housingAmount(country, year, metric);
  const previous = housingAmount(country, baseline, metric);
  const ratio = housingRatioAt(country, year, metric);
  const previousRatio = housingRatioAt(country, baseline, metric);
  if (amount === undefined || previous === undefined || ratio === undefined || previousRatio === undefined) return undefined;
  return { baseline, amount: amount - previous, amountPercent: (amount - previous) / previous * 100, ratio: ratio - previousRatio };
}

export function housingQuery(country: string, year: number) {
  return new URLSearchParams({ country, year: String(year) }).toString();
}

export function housingAtlasHash(country: string, year: number, metric: HousingMetric = 'rent') {
  const query = housingQuery(country, year);
  return '#housing?' + query + (metric === 'purchase' ? '&metric=purchase' : '');
}
