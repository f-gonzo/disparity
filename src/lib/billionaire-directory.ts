import rows from '../../data/billionaires/gapminder-2025.json';
import { DIRECTORY_PAGE_SIZE, type BillionaireRow } from './billionaires';

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

let rank = 0;
let previous = 0;
const directory: BillionaireRow[] = rows.map(([id, name, rawWorth, country, business, portrait], index) => {
  const millions = Number(rawWorth);
  if (millions !== previous) rank = index + 1;
  previous = millions;
  return { id: String(id), name: String(name), millions, country: String(country), business: String(business), portrait: String(portrait), rank };
});

const names = directory.map(entry => normalize(entry.name));

export function findBillionaires(query = '', offset = 0) {
  const needle = normalize(query.trim()).slice(0, 100);
  const matches = needle ? directory.filter((_, index) => names[index].includes(needle)) : directory;
  return { entries: matches.slice(offset, offset + DIRECTORY_PAGE_SIZE), total: matches.length };
}
