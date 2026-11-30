import { translateCopy } from './translate';
import { getTranslator } from "./translations";
import { leadingBillionaires } from './billionaire-directory';
import { directoryWorth } from './billionaires';
import { approximateAdults, equivalentAdults, formatShare, territoryName, wealthBrackets, type AtlasTopic, type WealthSnapshot } from './contracts';
import { fortunePercent } from './fortunes';
import { atlasArtwork, type Artwork } from './share-artwork';
import { metricLabel, type ShareReport } from './share-model';

export function atlasTopicArtwork(report: ShareReport, snapshot: WealthSnapshot, topic: AtlasTopic): Artwork {
  const { state, primary, domain } = report;
  const { locale, territory, year, metric } = state;
  const t = getTranslator(locale);
  const group = metricLabel(state);
  const extent = snapshot.territories[territory] ?? [];
  const row = extent.find(observation => observation.year === year);
  const scope = territoryName(territory, locale);
  const base = {
    locale, domain, territory, title: scope, subject: '', number: '', caption: '', detail: '',
    population: false, fill: 0, basis: '', source: report.source + ' · ' + year, quote: '',
  };
  switch (topic) {
    case 'ranking': {
      const population = Boolean(snapshot.territories.WO?.at(-1)?.equivalent);
      const ranked = Object.entries(snapshot.territories).flatMap(([code, observations]) => {
        const atYear = observations.find(observation => observation.year === year);
        const value = population ? (atYear?.equivalent?.[metric] ?? NaN) / 100 : atYear?.[metric];
        return code !== 'WO' && typeof value === 'number' && Number.isFinite(value)
          ? [{ code, value, people: equivalentAdults(atYear, metric), estimated: atYear?.estimated }] : [];
      }).sort((a, b) => b.value - a.value || a.code.localeCompare(b.code));
      const title = t("Wealth inequality ranking", "Classifica della disparità");
      const subject = population
        ? (t("Poorest adults with the same net wealth as the {arg1}", "Adulti più poveri con lo stesso patrimonio del {arg2}", { arg1: group.toLowerCase(), arg2: group }))
        : (t("Net wealth share held by the {arg1}", "Quota di patrimonio detenuta dal {arg2}", { arg1: group.toLowerCase(), arg2: group }));
      const rows = ranked.slice(0, 4).map(({ code, value, people, estimated }) => ({
        label: territoryName(code, locale) + (estimated ? ' †' : ''), value,
        amount: formatShare(value, locale), note: population && people !== undefined ? approximateAdults(people, locale) : undefined,
      }));
      return { ...base, territory: 'WO', map: atlasArtwork(report, snapshot).map, title, subject, detail: t("{arg1} countries with data", "{arg1} paesi con dati", { arg1: ranked.length }),
        source: base.source + (ranked.slice(0, 4).some(item => item.estimated) ? (t(" · † Estimate imputed by the source", " · † Stima imputata dalla fonte")) : ''),
        quote: [title, String(year), subject, ...rows.map(item => item.label + ' ' + item.amount)].join(' · '),
        series: { kind: 'bars', rows } };
    }
    case 'breakdown': {
      const title = t("Who owns what?", "Chi possiede cosa?");
      const subject = t("Share of net wealth by population group", "Quota di patrimonio netto per fascia");
      const middle = row ? wealthBrackets(row).middle40 : null;
      const groups = [[t("Richest 10%", "10% più ricco"), row?.top10, .1],
        [t("Middle 40%", "40% centrale"), middle, .4], [t("Poorest 50%", "50% più povero"), row?.bottom50, .5]] as const;
      const rows = groups.flatMap(([label, value, fraction]) => value == null ? [] : [{
        label, value, amount: formatShare(value, locale),
        note: row?.adults == null ? undefined : approximateAdults(row.adults * fraction, locale),
      }]);
      const detail = rows.some(item => item.value < 0) ? (t("Negative shares represent net debt.", "Le quote negative indicano debiti netti.")) : '';
      return { ...base, title, subject, caption: scope, detail, estimated: row?.estimated, quote: [title, scope, String(year), subject,
        ...rows.map(item => item.label + ' ' + item.amount)].join(' · '), series: { kind: 'bars', rows } };
    }
    case 'billionaires': {
      const title = t("The largest fortunes", "I maggiori patrimoni");
      const subject = t("Individual fortunes compared with the world’s poorest adults", "Patrimoni individuali a confronto con gli adulti più poveri del mondo");
      const rows = leadingBillionaires(territory).flatMap(person => person.worldEquivalent == null ? [] : [{
        label: person.name, value: person.worldEquivalent / 100, amount: fortunePercent(person.worldEquivalent, locale),
        note: [directoryWorth(person.millions, locale), person.worldPeople == null ? '' : approximateAdults(person.worldPeople, locale)].filter(Boolean).join(' · '),
      }]);
      const detail = t("Fortunes in constant 2021 US dollars", "Patrimoni in dollari costanti del 2021");
      return { ...base, title, subject, caption: scope, detail, basis: '2025', source: 'Gapminder 2025 · WID 2024 · CPI-U',
        quote: [title, scope, '2025', subject, ...rows.map(item => item.label + ' · ' + item.note + ' · ' + item.amount)].join(' · '),
        series: rows.length ? { kind: 'bars', rows } : { kind: 'notes', lines: [t("No profiles recorded.", "Nessun profilo censito.")] } };
    }
    case 'timeline': {
      const comparison = primary.equivalent != null;
      const points = extent.flatMap(observation => {
        const value = comparison ? (observation.equivalent?.[metric] ?? NaN) / 100 : observation[metric];
        return observation.year <= year && value != null && Number.isFinite(value) ? [{ year: observation.year, value }] : [];
      });
      const first = points[0]?.year ?? year;
      const basis = first === year ? String(year) : `${first}–${year}`;
      const title = t("Inequality over time", "La disparità nel tempo");
      const subject = comparison
        ? (t("Poorest adults with matching net wealth", "Gli adulti più poveri con lo stesso patrimonio"))
        : (t("Net wealth share held by the {arg1}", "Quota di patrimonio detenuta dal {arg2}", { arg1: group.toLowerCase(), arg2: group }));
      const number = formatShare(comparison ? primary.equivalent! / 100 : primary.share, locale);
      return { ...base, map: atlasArtwork(report, snapshot).map, title, subject, number, caption: `${scope} · ${group}`,
        detail: primary.people == null ? '' : approximateAdults(primary.people, locale),
        basis: '', quote: `${title} · ${scope} · ${basis} · ${group} · ${number} (${year})`,
        series: { kind: 'timeline', points } };
    }
    case 'methodology': {
      const title = t("How we measure wealth", "Come misuriamo la ricchezza");
      const subject = t("From the poorest adults to the richest", "Dal patrimonio dei più poveri a quello dei più ricchi");
      const lines = translateCopy(t, ['Start with the adults who have the least.', 'Add assets and debts up to the net wealth of the richest group.', 'Estimate how many people that takes, in the same place and year.'], ['Partiamo dagli adulti con meno patrimonio.', 'Sommiamo beni e debiti fino a raggiungere il patrimonio della fascia più ricca.', 'Stimiamo quante persone servono, per lo stesso luogo e anno.']);
      return { ...base, title, subject, quote: [title, ...lines].join(' '), series: { kind: 'notes', lines } };
    }
    case 'filings': {
      const title = t("SEC filings", "Depositi SEC");
      const subject = t("Reported trades by insiders at Amazon, Meta and Nvidia", "Operazioni dichiarate da insider di Amazon, Meta e Nvidia");
      const lines = translateCopy(t, ['The feed tracks Form 4 reports published through EDGAR.', 'Each transaction links to the original filing and its date.'], ['Il feed segue i moduli Form 4 pubblicati su EDGAR.', 'Ogni operazione rimanda al documento originale e alla sua data.']);
      return { ...base, title, subject, quote: [title, ...lines].join(' '), basis: 'FORM 4', source: 'U.S. SEC · EDGAR', series: { kind: 'notes', lines } };
    }
  }
}
