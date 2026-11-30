import { translateCopy } from './translate';
import { getTranslator } from "./translations";
import { isLocale } from './locales';
import { DIRECTORY_COUNTRIES, leadingBillionaires } from './billionaire-directory';
import { directoryCountryName, directoryWorth } from './billionaires';
import { approximateAdults } from './contracts';
import { fortunePercent } from './fortunes';
import type { Artwork } from './share-artwork';

export function sectionArtwork(id: string, domain: string): Artwork | null {
  const [kind, locale, subject, scope, extra] = id.split('.');
  if (kind !== 'section' || (!isLocale(locale)) || extra !== undefined) return null;
  const t = getTranslator(locale);
  const base = { locale, domain, title: '', subject: '', number: '', caption: '', detail: '', fill: 0,
    source: '', quote: '', basis: '', population: false } satisfies Artwork;
  if (subject === 'about' && scope === undefined) {
    const title = t("Make inequality visible", "La disparità va vista");
    const lead = t("An open project about wealth concentration", "Un progetto aperto sulla concentrazione della ricchezza");
    const lines = translateCopy(t, ['How many people does it take to match one fortune?', 'Explore the data, trace the sources and share the comparison.', 'Bring data, corrections and ideas to GitHub.'], ['Quante persone servono per eguagliare una sola fortuna?', 'Esplora i dati, risali alle fonti e condividi il confronto.', 'Contribuisci con dati, correzioni e idee su GitHub.']);
    return { ...base, title, subject: lead, source: 'Disparity · GitHub', quote: [title, lead, ...lines].join(' · '), series: { kind: 'notes', lines } };
  }
  if (subject === 'directory' && scope && (scope === 'WO' || DIRECTORY_COUNTRIES.includes(scope))) {
    const title = t("The billionaire directory", "L’archivio dei miliardari");
    const caption = scope === 'WO' ? (t("World", "Mondo")) : directoryCountryName(scope, locale);
    const lead = t("The largest fortunes compared with the world’s poorest adults.", "I maggiori patrimoni, confrontati con gli adulti più poveri del mondo.");
    const rows = leadingBillionaires(scope).flatMap(person => person.worldEquivalent == null ? [] : [{
      label: person.name, value: person.worldEquivalent / 100, amount: fortunePercent(person.worldEquivalent, locale),
      note: [directoryWorth(person.millions, locale), person.worldPeople == null ? '' : approximateAdults(person.worldPeople, locale)].filter(Boolean).join(' · '),
    }]);
    return { ...base, title, subject: lead, caption, territory: scope, basis: '2025', source: 'Gapminder 2025 · WID 2024 · CPI-U',
      detail: t("Constant 2021 US dollars", "Dollari costanti del 2021"),
      quote: [title, caption, '2025', lead, ...rows.map(row => row.label + ' ' + row.amount)].join(' · '), series: { kind: 'bars', rows } };
  }
  return null;
}
