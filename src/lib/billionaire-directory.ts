import rows from '../../data/billionaires/gapminder-2025.json';
import legacyPhotos from '../../data/billionaires/legacy-portraits.json';
import photos from '../../data/billionaires/portraits.json';
import { controlByPerson } from './company-control';
import { type PortraitCredit, directoryCountry, DIRECTORY_PAGE_SIZE, type BillionaireRow } from './billionaires';
import { archiveEquivalent } from './fortunes';

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

const photoCredits: Partial<Record<string, PortraitCredit>> = photos;
const legacyCredits: Partial<Record<string, PortraitCredit>> = legacyPhotos;

let rank = 0;
let previous = 0;
const directory: BillionaireRow[] = rows.map(([id, name, rawWorth, country, business, portrait, industry, company], index) => {
  const millions = Number(rawWorth);
  if (millions !== previous) rank = index + 1;
  previous = millions;
  const equivalence = archiveEquivalent(millions, 'WO');
  const slug = String(id);
  const photo = photoCredits[slug];
  return { id: slug, name: String(name), millions, country: directoryCountry(String(country)), business: String(business), portrait: photo ? 'archive/' + slug : String(portrait), photo: photo ?? legacyCredits[String(portrait)], companies: controlByPerson[slug], industry: String(industry), company: String(company), rank,
    worldEquivalent: equivalence?.percentile ?? null, worldPeople: equivalence?.count ?? null };
});

const names = directory.map(entry => normalize(entry.name));

const byId = new Map(directory.map(entry => [entry.id, entry]));
export const DIRECTORY_COUNTRIES = [...new Set(directory.map(entry => entry.country))].filter(Boolean);

export function directoryPerson(id: string) {
  return byId.get(id);
}

export function leadingBillionaires(territory: string, limit = 3) {
  return (territory === 'WO' ? directory : directory.filter(entry => entry.country === territory)).slice(0, limit);
}

export function findBillionaires(query = '', offset = 0, country = '') {
  const needle = normalize(query.trim()).slice(0, 100);
  const matches = needle || country
    ? directory.filter((entry, index) => (!country || entry.country === country) && (!needle || names[index].includes(needle)))
    : directory;
  return { entries: matches.slice(offset, offset + DIRECTORY_PAGE_SIZE), total: matches.length };
}
