import { leadingBillionaires } from './billionaire-directory';
import { directoryWorth } from './billionaires';
import { approximateAdults, equivalentAdults, formatShare, territoryName, wealthBrackets, type AtlasTopic, type WealthSnapshot } from './contracts';
import { fortunePercent } from './fortunes';
import { atlasArtwork, type Artwork } from './share-artwork';
import { metricLabel, type ShareReport } from './share-model';

export function atlasTopicArtwork(report: ShareReport, snapshot: WealthSnapshot, topic: AtlasTopic): Artwork {
  const { state, primary, domain } = report;
  const { locale, territory, year, metric } = state;
  const it = locale === 'it';
  const group = metricLabel(state);
  const extent = snapshot.territories[territory] ?? [];
  const row = extent.find(observation => observation.year === year);
  const scope = territoryName(territory, locale);
  const base = {
    locale, domain, territory, title: scope, subject: '', number: '', caption: '', detail: '',
    population: false, fill: 0, basis: String(year), source: report.source + ' · ' + year, quote: '',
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
      const title = it ? 'Classifica della disparità' : 'Wealth inequality ranking';
      const subject = population
        ? (it ? `Adulti più poveri con lo stesso patrimonio del ${group}` : `Poorest adults with the same net wealth as the ${group.toLowerCase()}`)
        : (it ? `Quota di patrimonio detenuta dal ${group}` : `Net wealth share held by the ${group.toLowerCase()}`);
      const rows = ranked.slice(0, 4).map(({ code, value, people, estimated }) => ({
        label: territoryName(code, locale) + (estimated ? ' †' : ''), value,
        amount: formatShare(value, locale), note: population && people !== undefined ? approximateAdults(people, locale) : undefined,
      }));
      return { ...base, territory: 'WO', map: atlasArtwork(report, snapshot).map, title, subject, detail: it ? `${ranked.length} paesi con dati` : `${ranked.length} countries with data`,
        source: base.source + (ranked.slice(0, 4).some(item => item.estimated) ? (it ? ' · † Stima imputata dalla fonte' : ' · † Estimate imputed by the source') : ''),
        quote: [title, String(year), subject, ...rows.map(item => item.label + ' ' + item.amount)].join(' · '),
        series: { kind: 'bars', rows } };
    }
    case 'breakdown': {
      const title = it ? 'Chi possiede cosa?' : 'Who owns what?';
      const subject = it ? 'Quota di patrimonio netto per fascia' : 'Share of net wealth by population group';
      const middle = row ? wealthBrackets(row).middle40 : null;
      const groups = [[it ? '10% più ricco' : 'Richest 10%', row?.top10, .1],
        [it ? '40% centrale' : 'Middle 40%', middle, .4], [it ? '50% più povero' : 'Poorest 50%', row?.bottom50, .5]] as const;
      const rows = groups.flatMap(([label, value, fraction]) => value == null ? [] : [{
        label, value, amount: formatShare(value, locale),
        note: row?.adults == null ? undefined : approximateAdults(row.adults * fraction, locale),
      }]);
      const detail = rows.some(item => item.value < 0) ? (it ? 'Le quote negative indicano debiti netti.' : 'Negative shares represent net debt.') : '';
      return { ...base, title, subject, caption: scope, detail, estimated: row?.estimated, quote: [title, scope, String(year), subject,
        ...rows.map(item => item.label + ' ' + item.amount)].join(' · '), series: { kind: 'bars', rows } };
    }
    case 'billionaires': {
      const title = it ? 'I maggiori patrimoni' : 'The largest fortunes';
      const subject = it ? 'Patrimoni individuali a confronto con gli adulti più poveri del mondo' : 'Individual fortunes compared with the world’s poorest adults';
      const rows = leadingBillionaires(territory).flatMap(person => person.worldEquivalent == null ? [] : [{
        label: person.name, value: person.worldEquivalent / 100, amount: fortunePercent(person.worldEquivalent, locale),
        note: [directoryWorth(person.millions, locale), person.worldPeople == null ? '' : approximateAdults(person.worldPeople, locale)].filter(Boolean).join(' · '),
      }]);
      const detail = it ? 'Patrimoni in dollari costanti del 2021' : 'Fortunes in constant 2021 US dollars';
      return { ...base, title, subject, caption: scope, detail, basis: '2025', source: 'Gapminder 2025 · WID 2024 · CPI-U',
        quote: [title, scope, '2025', subject, ...rows.map(item => item.label + ' · ' + item.note + ' · ' + item.amount)].join(' · '),
        series: rows.length ? { kind: 'bars', rows } : { kind: 'notes', lines: [it ? 'Nessun profilo censito.' : 'No profiles recorded.'] } };
    }
    case 'timeline': {
      const comparison = primary.equivalent != null;
      const points = extent.flatMap(observation => {
        const value = comparison ? (observation.equivalent?.[metric] ?? NaN) / 100 : observation[metric];
        return observation.year <= year && value != null && Number.isFinite(value) ? [{ year: observation.year, value }] : [];
      });
      const first = points[0]?.year ?? year;
      const basis = first === year ? String(year) : `${first}–${year}`;
      const title = it ? 'La disparità nel tempo' : 'Inequality over time';
      const subject = comparison
        ? (it ? 'Gli adulti più poveri con lo stesso patrimonio' : 'Poorest adults with matching net wealth')
        : (it ? `Quota di patrimonio detenuta dal ${group}` : `Net wealth share held by the ${group.toLowerCase()}`);
      const number = formatShare(comparison ? primary.equivalent! / 100 : primary.share, locale);
      return { ...base, map: atlasArtwork(report, snapshot).map, title, subject, number, caption: `${scope} · ${group}`,
        detail: primary.people == null ? '' : approximateAdults(primary.people, locale),
        basis, quote: `${title} · ${scope} · ${basis} · ${group} · ${number} (${year})`,
        series: { kind: 'timeline', points } };
    }
    case 'methodology': {
      const title = it ? 'Come misuriamo la ricchezza' : 'How we measure wealth';
      const subject = it ? 'Dal patrimonio dei più poveri a quello dei più ricchi' : 'From the poorest adults to the richest';
      const lines = it ? ['Partiamo dagli adulti con meno patrimonio.', 'Sommiamo beni e debiti fino a raggiungere il patrimonio della fascia più ricca.', 'Stimiamo quante persone servono, per lo stesso luogo e anno.']
        : ['Start with the adults who have the least.', 'Add assets and debts up to the net wealth of the richest group.', 'Estimate how many people that takes, in the same place and year.'];
      return { ...base, title, subject, quote: [title, ...lines].join(' '), series: { kind: 'notes', lines } };
    }
    case 'filings': {
      const title = it ? 'Depositi SEC' : 'SEC filings';
      const subject = it ? 'Operazioni dichiarate da insider di Amazon, Meta e Nvidia' : 'Reported trades by insiders at Amazon, Meta and Nvidia';
      const lines = it ? ['Il feed segue i moduli Form 4 pubblicati su EDGAR.', 'Ogni operazione rimanda al documento originale e alla sua data.']
        : ['The feed tracks Form 4 reports published through EDGAR.', 'Each transaction links to the original filing and its date.'];
      return { ...base, title, subject, quote: [title, ...lines].join(' '), basis: 'FORM 4', source: 'U.S. SEC · EDGAR', series: { kind: 'notes', lines } };
    }
  }
}
