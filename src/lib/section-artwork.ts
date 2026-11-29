import { DIRECTORY_COUNTRIES, leadingBillionaires } from './billionaire-directory';
import { directoryCountryName, directoryWorth } from './billionaires';
import { approximateAdults } from './contracts';
import { fortunePercent } from './fortunes';
import type { Artwork } from './share-artwork';

export function sectionArtwork(id: string, domain: string): Artwork | null {
  const [kind, locale, subject, scope, extra] = id.split('.');
  if (kind !== 'section' || (locale !== 'en' && locale !== 'it') || extra !== undefined) return null;
  const it = locale === 'it';
  const base = { locale, domain, title: '', subject: '', number: '', caption: '', detail: '', fill: 0,
    source: '', quote: '', basis: '', population: false } satisfies Artwork;
  if (subject === 'about' && scope === undefined) {
    const title = it ? 'La disparità va vista' : 'Make inequality visible';
    const lead = it ? 'Un progetto aperto sulla concentrazione della ricchezza' : 'An open project about wealth concentration';
    const lines = it ? ['Quante persone servono per eguagliare una sola fortuna?', 'Esplora i dati, risali alle fonti e condividi il confronto.', 'Contribuisci con dati, correzioni e idee su GitHub.']
      : ['How many people does it take to match one fortune?', 'Explore the data, trace the sources and share the comparison.', 'Bring data, corrections and ideas to GitHub.'];
    return { ...base, title, subject: lead, source: 'Disparity · GitHub', quote: [title, lead, ...lines].join(' · '), series: { kind: 'notes', lines } };
  }
  if (subject === 'directory' && scope && (scope === 'WO' || DIRECTORY_COUNTRIES.includes(scope))) {
    const title = it ? 'L’archivio dei miliardari' : 'The billionaire directory';
    const caption = scope === 'WO' ? (it ? 'Mondo' : 'World') : directoryCountryName(scope, locale);
    const lead = it ? 'I maggiori patrimoni, confrontati con gli adulti più poveri del mondo.' : 'The largest fortunes compared with the world’s poorest adults.';
    const rows = leadingBillionaires(scope).flatMap(person => person.worldEquivalent == null ? [] : [{
      label: person.name, value: person.worldEquivalent / 100, amount: fortunePercent(person.worldEquivalent, locale),
      note: [directoryWorth(person.millions, locale), person.worldPeople == null ? '' : approximateAdults(person.worldPeople, locale)].filter(Boolean).join(' · '),
    }]);
    return { ...base, title, subject: lead, caption, territory: scope, basis: '2025', source: 'Gapminder 2025 · WID 2024 · CPI-U',
      detail: it ? 'Dollari costanti del 2021' : 'Constant 2021 US dollars',
      quote: [title, caption, '2025', lead, ...rows.map(row => row.label + ' ' + row.amount)].join(' · '), series: { kind: 'bars', rows } };
  }
  return null;
}
