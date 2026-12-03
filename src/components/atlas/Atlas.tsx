'use client';

import Icon from '@/components/Icon';
import { trackAnalytics, useAnalyticsConsent } from "@/lib/analytics";
import { useTranslations } from "@/components/LanguageMessages";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import ShareButton from '@/components/share/ShareButton';
import Filings from '@/components/Filings';
import Image from 'next/image';
import Link from 'next/link';
import ReleaseBadge from '@/components/ReleaseBadge';
import SiteHeader from '@/components/SiteHeader';
import HousingControls from '@/components/housing/HousingControls';
import HousingFigures from '@/components/housing/HousingFigures';
import { housingDefinition, housingMetricName } from '@/components/housing/housing-copy';
import { directoryProfilePath, directoryWorth, type BillionaireRow } from '@/lib/billionaires';
import { wealthClaim, type Translate } from '@/lib/translate';
import { formattingLocale, languageLinks, territoryLanguages } from '@/lib/locales';
import { atlasPath, billionairesPath, housingPath } from '@/lib/site';
import { housingAtlasHash, housingCountries, housingCountry, housingQuery, housingRatioAt, housingThresholds, housingYear, latestHousingYear, type HousingMetric } from '@/lib/housing';
import { fortunePercent } from '@/lib/fortunes';
import SidePanel from './SidePanel';
import {
  DEFAULT_ATLAS_METRIC, TERRITORIES, approximateAdults, createReportId, equivalentAdults, formatAdultCount, formatShare, metricLabel, richestFraction, territoryName, wealthBrackets,
  type AtlasTopic, type Locale, type Metric, type ReportState,
  type WealthObservation, type WealthSnapshot,
} from '@/lib/contracts';
import MapStage from './MapStage';
import AtlasTimeline from './AtlasTimeline';
import { colorsForYear, housingMapOverview, PALETTE, NO_DATA } from './geometry';
import styles from './atlas.module.css';

const motionQuery = '(prefers-reduced-motion: reduce)';

function observeMotion(listener: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

function reducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

function staticMotion() {
  return true;
}

function observations(snapshot: WealthSnapshot, code: string, metric: Metric) {
  return (snapshot.territories[code] ?? []).filter(row => typeof row[metric] === 'number').map(row => row.year);
}

function selectableYears(snapshot: WealthSnapshot, territory: string, comparison: string | null, metric: Metric) {
  const primary = observations(snapshot, territory, metric);
  if (comparison) {
    const secondary = new Set(observations(snapshot, comparison, metric));
    const shared = primary.filter(year => secondary.has(year));
    if (shared.length > 0) return shared.sort((first, second) => first - second);
  }
  const available = primary.length > 0 ? primary : Object.values(snapshot.territories)
    .flatMap(rows => rows.filter(row => typeof row[metric] === 'number').map(row => row.year));
  return [...new Set(available)].sort((first, second) => first - second);
}

const tabs = ['billionaires', 'breakdown', 'ranking'] as const;
type AtlasTab = typeof tabs[number];

type AtlasPanel = 'distribution' | 'ranking' | 'fortunes' | 'filings' | 'methodology';

function Countries({ locale, value, territories, locating, locationMessage, onChange, onLocate }: {
  locale: Locale; value: string; territories: string[]; locating: boolean; locationMessage: string;
  onChange: (value: string) => void; onLocate: () => void;
}) {
  const t = useTranslations(locale);
  const world = value === 'WO';
  const options = territories.filter(code => !['WO', 'US', 'CA'].includes(code))
    .map(code => [code, territoryName(code, locale)] as const)
    .sort((first, second) => first[1].localeCompare(second[1], formattingLocale(locale)));

  return (
    <div className={styles.countryControls}>
      <label className={styles.filter}>
        <span>{t("Territory", "Territorio")}</span>
        <select value={value} onChange={event => onChange(event.target.value)}>
          <option value="WO">{territoryName('WO', locale)}</option>
          <option value="US">{territoryName('US', locale)}</option>
          {territories.includes('CA') && <option value="CA">{territoryName('CA', locale)}</option>}
          {options.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <button className={styles.locate} type="button" onClick={onLocate} disabled={locating} aria-busy={locating}>
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6" stroke="currentColor" />
          {world ? <><circle cx="8" cy="8" r="2" fill="currentColor" /><path d="M8 0v3m0 10v3M0 8h3m10 0h3" stroke="currentColor" /></>
            : <><ellipse cx="8" cy="8" rx="2.6" ry="6" stroke="currentColor" /><path d="M2 8h12" stroke="currentColor" /></>}
        </svg>
        {world ? (t("Your country", "Il tuo paese")) : (t("Back to world", "Torna al mondo"))}
      </button>
      <span className={styles.locationStatus} role="status">{locationMessage}</span>
    </div>
  );
}

function Outcome({ observation, comparison, comparisonCode, metric, territory, locale, year, playing }: {
  observation?: WealthObservation; comparison?: WealthObservation; comparisonCode: string | null;
  metric: Metric; territory: string; locale: Locale; year: number; playing: boolean;
}) {
  const t = useTranslations(locale);
  const group = metricLabel({ metric, locale });
  const headlineGroup = group.toLocaleLowerCase(locale);
  const [headline, ending] = wealthClaim(t, headlineGroup, '\u0000').split('\u0000');
  const values = [
    { code: territory, row: observation },
    ...(comparisonCode ? [{ code: comparisonCode, row: comparison }] : []),
  ];

  return (
    <>
      <div className={styles.dataKicker}><i aria-hidden="true" />{t("Net wealth", "Patrimonio netto")}
      </div>
      <div className={comparisonCode ? styles.pairedOutcomes : undefined} aria-live={playing ? 'off' : 'polite'}>
        {values.map(({ code, row }) => {
          const equivalent = row?.equivalent?.[metric];
          const share = row?.[metric];
          const adults = equivalentAdults(row, metric);
          const richest = row?.adults == null ? undefined : row.adults * richestFraction(metric);
          const hasEquivalent = typeof equivalent === 'number';
          const hasShare = typeof share === 'number';
          const overlap = hasEquivalent && equivalent > (metric === 'top01' ? 99.9 : 99);
          return (
            <div key={code} className={styles.outcome}>
              <h2 className={styles.territoryTitle}>{territoryName(code, locale)}</h2>
              {hasEquivalent ? (
                <>
                  <p className={styles.statLead}>{headline.split(headlineGroup)
                    .flatMap((part, index) => index ? [<strong key={index}>{headlineGroup}</strong>, part] : [part])}</p>
                  <div className={styles.statReadout}>
                    <p key={playing ? code : `${code}-${metric}-${year}`} className={styles.stat}>{formatShare(equivalent / 100, locale)}</p>
                    <p className={styles.statFoot}>{ending?.trim().replace(/\.$/, '')}</p>
                  </div>
                  {overlap && <small>{t("The two groups overlap.", "Le due fasce si sovrappongono.")}</small>}
                </>
              ) : (
                <>
                  <p className={styles.stat}>{hasShare ? formatShare(share, locale) : '—'}</p>
                  <p className={styles.statFoot}>{hasShare
                    ? (t("{arg1} wealth share. Equivalence unavailable.", "Quota del {arg1}. Equivalenza non disponibile.", { arg1: group }))
                    : (t("Data unavailable.", "Dato non disponibile."))}</p>
                </>
              )}
              {(adults !== undefined || richest !== undefined) && <dl className={styles.populationPair}>
                {richest !== undefined && <div><dt>{t("Richest adults", "Adulti più ricchi")}</dt>
                  <dd>≈ {formatAdultCount(richest, locale)} {t("adults", "adulti")}</dd></div>}
                {adults !== undefined && <div><dt>{t("Poorest adults", "Adulti più poveri")}</dt>
                  <dd>≈ {formatAdultCount(adults, locale)} {t("adults", "adulti")}</dd></div>}
              </dl>}
              <div className={styles.percentRail} aria-hidden="true">
                <i style={{ width: `${Math.max(0, Math.min(100, equivalent ?? (share ?? 0) * 100))}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function NearbyProfiles({ people, territory, locale }: { people: BillionaireRow[]; territory: string; locale: Locale }) {
  const t = useTranslations(locale);
  return (
    <section className={styles.nearby} aria-labelledby="fortunes-territory">
      <h3 className={styles.fortunesTerritory} id="fortunes-territory">{territoryName(territory, locale)}</h3>
      {people.length ? (
        <>
        <p className={styles.profileBasis}>{t("2025 · 2021 USD · world’s poorest adults", "2025 · USD 2021 · adulti più poveri al mondo")}</p>
        <ul>
          {people.map(person => (
            <li key={person.id}>
              <Link href={directoryProfilePath(person.id, locale)}>
                {person.portrait
                  ? <Image src={`/portraits/${person.portrait}.jpg`} alt="" width={28} height={30} />
                  : <span className={styles.profileInitial} aria-hidden="true">{person.name.slice(0, 1)}</span>}
                <span>{person.name}</span>
                <span className={styles.profileNumbers}>
                  <strong>{directoryWorth(person.millions, locale)}</strong>
                  {person.worldEquivalent !== null && <small>
                    {t("poorest {percent}", "il {percent} più povero", { percent: fortunePercent(person.worldEquivalent, locale) })}
                    {person.worldPeople != null && <span className={styles.inlinePopulation}>≈ {formatAdultCount(person.worldPeople, locale)}</span>}
                  </small>}
                </span>
                <Icon name="arrow-up-right" />
              </Link>
            </li>
          ))}
        </ul>
        </>
      ) : <p>{t("No fortunes recorded for this territory.", "Nessun profilo censito per questo territorio.")}</p>}
      <Link className={styles.directoryLink} href={billionairesPath(locale) + (territory === 'WO' ? '' : '?country=' + territory) + '#billionaires'}>
        {t("Open the billionaire directory", "Apri l’archivio dei miliardari")} <Icon name="arrow-up-right" />
      </Link>
    </section>
  );
}

type RankedCountry = { code: string; value: number; adults?: number };

function CountryRanking({ rows, locale, active, onPick }: {
  rows: RankedCountry[]; locale: Locale; active: string; onPick: (code: string) => void;
}) {
  return (
    <ol className={styles.rankingRows}>
      {rows.map(({ code, value, adults }, index) => (
        <li key={code}>
          <button type="submit" aria-current={active === code ? 'true' : undefined} onClick={() => onPick(code)}>
            <span className={styles.rankIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span>{territoryName(code, locale)}</span>
            <span className={styles.rankValue}>
              <strong>{formatShare(value, locale)}</strong>
              {adults !== undefined && <small>≈ {formatAdultCount(adults, locale)}</small>}
            </span>
            <Icon name="arrow-up-right" />
          </button>
        </li>
      ))}
    </ol>
  );
}

function distributionRows(row: WealthObservation | undefined, t: Translate) {
  return [
    { group: t("Poorest", "Più poveri"), fraction: .5, value: row?.bottom50, tone: 'poor' },
    { group: t("Middle", "Fascia centrale"), fraction: .4, value: row ? wealthBrackets(row).middle40 : null, tone: 'middle' },
    { group: t("Richest", "Più ricchi"), fraction: .1, value: row?.top10, tone: 'rich' },
  ];
}

function Distribution({ locale, territory, comparison, observation, comparisonObservation }: {
  locale: Locale; territory: string; comparison: string | null;
  observation?: WealthObservation; comparisonObservation?: WealthObservation;
}) {
  const t = useTranslations(locale);
  const places = [
    { code: territory, row: observation },
    ...(comparison ? [{ code: comparison, row: comparisonObservation }] : []),
  ];
  const scale = Math.max(1, ...places.flatMap(({ row }) => distributionRows(row, t).map(group => group.value ?? 0)));
  const minimum = Math.min(0, ...places.flatMap(({ row }) => distributionRows(row, t).map(group => group.value ?? 0)));
  const range = scale - minimum;
  const zero = -minimum / range * 100;

  return (
    <section id="distribution" className={styles.distribution}>
      <p>{t("Each row compares how many adults are in a group with how much of the net wealth they own.", "Ogni riga mette a confronto la quota di adulti di una fascia e la quota di patrimonio netto che quella fascia possiede.")}</p>
      {places.map(({ code, row }) => (
        <div key={code} className={styles.distributionGroup}>
          <h3>{territoryName(code, locale)}</h3>
          <ul>
            {distributionRows(row, t).map(({ group, fraction, value, tone }) => (
              <li key={group} data-tone={tone}>
                <span className={styles.distributionLabel}>{group}{row?.adults !== undefined && <small>{approximateAdults(row.adults * fraction, locale)}</small>}</span>
                <div className={styles.groupBars} style={{ '--bar-zero': `${zero}%` } as CSSProperties}>
                  <div>
                    <span>{t("Share of adults", "Quota di adulti")}</span><strong>{formatShare(fraction, locale)}</strong>
                    <div className={styles.groupTrack} aria-hidden="true"><i style={{ left: `${zero}%`, width: `${fraction / range * 100}%` }} /></div>
                  </div>
                  <div>
                    <span>{t("Share of net wealth", "Quota di patrimonio")}</span><strong>{value == null ? '—' : formatShare(value, locale)}</strong>
                    <div className={styles.groupTrack} aria-hidden="true">{value != null && <i
                      style={{ left: `${(Math.min(value, 0) - minimum) / range * 100}%`, width: `${Math.abs(value) / range * 100}%` }} />}</div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p>{t("Net wealth is what people own minus what they owe. A negative share means the group owes more than it owns.", "Il patrimonio netto è ciò che si possiede meno i debiti. Una quota negativa indica che la fascia deve più di quanto possiede.")}</p>
    </section>
  );
}

function PortraitPreview({ people, locale }: { people: BillionaireRow[]; locale: Locale }) {
  const t = useTranslations(locale);
  if (!people.length) return <p className={styles.tabEmpty}>{t("No fortunes recorded for this territory.", "Nessun profilo censito per questo territorio.")}</p>;
  return <ul className={styles.portraitPreview}>
    {people.map(person => (
      <li key={person.id}>
        <Link href={directoryProfilePath(person.id, locale)}>
          {person.portrait
            ? <Image src={`/portraits/${person.portrait}.jpg`} alt="" width={54} height={61} />
            : <span className={styles.tabInitial} aria-hidden="true">{person.name.slice(0, 1)}</span>}
          <span>{person.name}</span>
        </Link>
      </li>
    ))}
  </ul>;
}

function BreakdownPreview({ row, locale }: { row?: WealthObservation; locale: Locale }) {
  const t = useTranslations(locale);
  return <table className={styles.breakdownPreview}>
    <thead><tr><th scope="col">{t("Group", "Fascia")}</th><th scope="col">{t("Adults", "Adulti")}</th>
      <th scope="col">{t("Net wealth", "Patrimonio")}</th></tr></thead>
    <tbody>{distributionRows(row, t).map(({ group, fraction, value }) => <tr key={group}>
      <th scope="row">{group}</th><td>{formatShare(fraction, locale)}</td><td>{value == null ? '—' : formatShare(value, locale)}</td>
    </tr>)}</tbody>
  </table>;
}

export default function Atlas({ snapshot, locale, initialState, fromShare = false, methodology, profiles, initialTopic }: {
  snapshot: WealthSnapshot; locale: Locale; initialState?: ReportState; fromShare?: boolean;
  initialTopic?: AtlasTopic; methodology: ReactNode; profiles: Record<string, BillionaireRow[]>;
}) {
  const t = useTranslations(locale);
  const [selection, setSelection] = useState<ReportState>(() => initialState ?? {
    locale,
    revision: snapshot.revision,
    territory: 'WO',
    comparison: null,
    metric: DEFAULT_ATLAS_METRIC,
    year: selectableYears(snapshot, 'WO', null, DEFAULT_ATLAS_METRIC).at(-1) ?? 2024,
  });
  const [viewRevision, setViewRevision] = useState(0);
  const [showHousing, setShowHousing] = useState(false);
  const [housingSelection, setHousingSelection] = useState(() => ({
    country: housingCountry(initialState?.territory), year: latestHousingYear, metric: 'rent' as HousingMetric,
  }));
  const [housingFocus, setHousingFocus] = useState(housingMapOverview);
  const housingOpened = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const locationRequest = useRef<AbortController>(null);
  const analyticsConsent = useAnalyticsConsent();
  const atlasOpened = useRef(false);
  const [tab, setTab] = useState<AtlasTab>(() => tabs.find(value => value === initialTopic) ?? 'billionaires');
  const tabId = useId();
  const [panel, setPanel] = useState<AtlasPanel | null>(initialTopic === 'methodology' || initialTopic === 'filings' ? initialTopic : null);
  const reduceMotion = useSyncExternalStore(observeMotion, reducedMotion, staticMotion);
  const { territory, comparison, metric, year } = selection;
  const availableYears = useMemo(() => selectableYears(snapshot, territory, comparison, metric), [snapshot, territory, comparison, metric]);
  const years = useMemo(() => availableYears.includes(year) ? availableYears : [...availableYears, year].sort((first, second) => first - second), [availableYears, year]);
  const equivalence = Boolean(snapshot.territories.WO?.at(-1)?.equivalent);
  const colors = useMemo(() => colorsForYear(snapshot, year, metric, equivalence), [snapshot, year, metric, equivalence]);
  const housingColors = useMemo(() => Object.fromEntries(housingCountries.map(code => {
    const value = housingRatioAt(code, housingSelection.year, housingSelection.metric);
    if (value === undefined) return [code, NO_DATA];
    const band = housingThresholds[housingSelection.metric].findIndex(stop => value < stop);
    return [code, PALETTE[band < 0 ? PALETTE.length - 1 : band]];
  })), [housingSelection.year, housingSelection.metric]);
  const ranking = useMemo(() => TERRITORIES.flatMap(code => {
    if (code === 'WO') return [];
    const row = snapshot.territories[code]?.find(point => point.year === year);
    const value = equivalence ? (row?.equivalent?.[metric] ?? NaN) / 100 : row?.[metric];
    return typeof value === 'number' && Number.isFinite(value) ? [{ code, value, adults: equivalence ? equivalentAdults(row, metric) : undefined }] : [];
  }).sort((first, second) => second.value - first.value || first.code.localeCompare(second.code)), [snapshot, year, metric, equivalence]);
  const territories = useMemo(() => Object.keys(snapshot.territories), [snapshot]);
  const observation = snapshot.territories[territory]?.find(row => row.year === year);
  const comparisonObservation = comparison ? snapshot.territories[comparison]?.find(row => row.year === year) : undefined;
  const yearIndex = Math.max(0, years.indexOf(year));
  const hasComparableValues = typeof observation?.[metric] === 'number' && (comparison === null || typeof comparisonObservation?.[metric] === 'number');

  useEffect(() => () => locationRequest.current?.abort(), []);

  useEffect(() => {
    if (analyticsConsent !== "granted" || atlasOpened.current) return;
    atlasOpened.current = true;
    trackAnalytics("atlas_open", { language: locale, entry: fromShare ? "shared" : "atlas" });
  }, [analyticsConsent, fromShare, locale]);

  useEffect(() => {
    if (!playing || yearIndex >= years.length - 1) return;
    const next = years[yearIndex + 1];
    const timer = window.setTimeout(() => {
      setSelection(current => ({ ...current, year: next }));
      if (yearIndex + 1 === years.length - 1) setPlaying(false);
    }, 460);
    return () => window.clearTimeout(timer);
  }, [playing, yearIndex, years]);

  useEffect(() => {
    function openHash() {
      const hash = window.location.hash.slice(1);
      if (hash === 'housing' || hash.startsWith('housing?')) {
        const query = new URLSearchParams(hash.slice('housing?'.length));
        setHousingSelection(current => ({
          country: housingCountry(query.get('country'), current.country),
          year: housingYear(query.get('year')),
          metric: query.get('metric') === 'purchase' ? 'purchase' : 'rent',
        }));
        setPlaying(false);
        setPanel(null);
        housingOpened.current = true;
        setShowHousing(true);
        return;
      }
      if (hash !== 'atlas') setShowHousing(false);
      if (hash === 'billionaires') window.location.replace(billionairesPath(locale) + '#billionaires');
      if (hash === 'distribution' || hash === 'ranking' || hash === 'fortunes' || hash === 'methodology' || hash === 'filings') setPanel(hash);
    }
    openHash();
    window.addEventListener('hashchange', openHash);
    return () => window.removeEventListener('hashchange', openHash);
  }, [locale]);

  const housingHash = housingAtlasHash(housingSelection.country, housingSelection.year, housingSelection.metric);

  useEffect(() => {
    if (showHousing && window.location.hash !== housingHash) window.history.replaceState(null, '', housingHash);
  }, [showHousing, housingHash]);

  function chooseAtlasView(next: boolean) {
    if (showHousing === next) return;
    setPlaying(false);
    setShowHousing(next);
    setViewRevision(current => current + 1);
    if (next && !housingOpened.current) {
      housingOpened.current = true;
      if (housingCountries.includes(territory)) setHousingSelection(current => ({ ...current, country: territory }));
    }
    if (!next && window.location.hash.startsWith('#housing')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function chooseHousingCountry(code: string) {
    if (code !== housingSelection.country) trackAnalytics("atlas_country_select", { country_code: code, atlas_view: "housing" });
    setHousingSelection(current => ({ ...current, country: code }));
    setHousingFocus(code);
    setViewRevision(current => current + 1);
  }

  function resetHousingMap() {
    setHousingFocus(housingMapOverview);
    setViewRevision(current => current + 1);
  }

  function choose(next: Pick<ReportState, 'territory' | 'comparison' | 'metric'>) {
    setPlaying(false);
    setSelection(current => {
      const supportedYears = selectableYears(snapshot, next.territory, next.comparison, next.metric);
      const nextYear = supportedYears.includes(current.year) ? current.year : supportedYears.at(-1) ?? current.year;
      return { ...current, ...next, year: nextYear };
    });
  }

  function chooseTerritory(code: string, userSelected = true) {
    if (userSelected && code !== "WO" && code !== territory) {
      trackAnalytics("atlas_country_select", { country_code: code, atlas_view: "wealth" });
    }
    locationRequest.current?.abort();
    setLocating(false);
    setLocationMessage('');
    setViewRevision(current => current + 1);
    choose({ territory: code, comparison: null, metric });
  }

  async function locateCountry() {
    if (territory !== 'WO') {
      chooseTerritory('WO');
      return;
    }

    const controller = new AbortController();
    locationRequest.current?.abort();
    locationRequest.current = controller;
    setLocationMessage('');
    setLocating(true);
    try {
      const response = await fetch('/api/country', { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error('Country lookup unavailable');
      const { country } = await response.json();
      if (controller.signal.aborted) return;
      if (typeof country === 'string' && territories.includes(country)) chooseTerritory(country, false);
      else setLocationMessage(t("Your country is unavailable in the atlas.", "Paese non disponibile nell’atlante."));
    } catch {
      if (!controller.signal.aborted) setLocationMessage(t("Country not detected. Choose it from the menu.", "Paese non rilevato. Sceglilo dal menu."));
    } finally {
      if (locationRequest.current === controller) locationRequest.current = null;
      if (!controller.signal.aborted) setLocating(false);
    }
  }

  function togglePlayback() {
    if (!playing && yearIndex >= years.length - 1 && years.length > 1) {
      setSelection(current => ({ ...current, year: years[0] }));
    }
    setPlaying(current => !current);
  }

  const sourceDate = new Date(snapshot.source.checkedAt);
  const sourceUpdated = Number.isFinite(sourceDate.valueOf()) ? new Intl.DateTimeFormat(formattingLocale(locale), {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(sourceDate) : null;

  const rankingTitle = t("Most unequal countries", "Paesi con più disparità");
  const rankingBasis = equivalence
    ? (t("Poorest adults with equivalent net wealth", "Adulti più poveri con ricchezza equivalente"))
    : (t("Share of net wealth held by the top group", "Quota di patrimonio netto della fascia più ricca"));
  const tabLabels = { billionaires: t("Billionaires", "Miliardari"), ranking: t("Ranking", "Classifica"), breakdown: t("Breakdown", "Ripartizione") };
  const tabDetail = tab === 'billionaires'
    ? (t("Explore fortunes", "Esplora i patrimoni"))
    : tab === 'ranking' ? (t("Full ranking", "Classifica completa")) : (t("Full breakdown", "Vedi la ripartizione"));
  const panelTitle = {
    ranking: rankingTitle,
    distribution: t("Who owns what?", "Chi possiede cosa?"),
    fortunes: t("Largest fortunes", "I maggiori patrimoni"),
    filings: t("SEC filings", "Depositi SEC"),
    methodology: t("How we measure wealth", "Come misuriamo la ricchezza"),
  };
  return (
    <div className={styles.atlas} lang={locale}>
      <a className="skip-link" href="#atlas">{t("Skip to the atlas", "Vai all’atlante")}</a>
      <SiteHeader locale={locale} section="atlas" preferredLanguages={territoryLanguages[showHousing ? housingSelection.country : territory]}
        onAtlasNavigate={showHousing ? () => chooseAtlasView(false) : undefined}
        alternates={showHousing
        ? languageLinks(code => atlasPath(code) + housingHash)
        : fromShare || territory !== 'WO' || metric !== DEFAULT_ATLAS_METRIC || year !== snapshot.territories.WO?.findLast(row => row[DEFAULT_ATLAS_METRIC] !== null)?.year
        ? languageLinks((locale) => '/s/' + createReportId({ ...selection, locale }, fromShare ? initialTopic : undefined)) : undefined} />
      <main className={styles.workspace} id="atlas" lang={locale}>
        <div className={styles.mapHeader} data-housing={showHousing}>
          <header className={styles.intro}>
            <h1>
              {showHousing ? t("The housing atlas", "Atlante dell’abitare") : t("The wealth atlas", "Atlante della ricchezza")}
              {showHousing && <ReleaseBadge stage="Alpha" />}
            </h1>
            <div className={styles.viewSwitch} role="group" aria-label={t("Atlas view", "Vista dell’atlante")}>
              <button type="button" aria-pressed={!showHousing} onClick={() => chooseAtlasView(false)}>{t("Wealth", "Ricchezza")}</button>
              <button type="button" aria-pressed={showHousing} onClick={() => chooseAtlasView(true)}>{t("Housing", "Casa")}</button>
            </div>
          </header>
          {!showHousing && <AtlasTimeline state={selection} years={years} yearIndex={yearIndex} playing={playing}
            initiallyOpen={initialTopic === 'timeline'} canShare={hasComparableValues} onPlay={togglePlayback}
            onPause={() => setPlaying(false)} onYear={next => {
              setPlaying(false);
              setSelection(current => ({ ...current, year: next }));
            }} />}
        </div>
        <MapStage
            snapshot={snapshot}
            language={locale}
            colors={showHousing ? housingColors : colors}
            focus={showHousing ? housingFocus : comparison ? 'WO' : territory}
            selected={showHousing ? housingSelection.country : territory}
            comparison={showHousing ? null : comparison}
            reduceMotion={reduceMotion}
            viewRevision={viewRevision}
            metric={metric}
            year={year}
            equivalence={equivalence}
            housing={showHousing ? housingSelection : undefined}
            onPick={showHousing ? chooseHousingCountry : chooseTerritory}
            onReset={showHousing ? resetHousingMap : () => chooseTerritory('WO')}
        />

        {showHousing ? <>
          <aside className={styles.figure} aria-label={t("Housing affordability", "Accessibilità economica della casa")}>
            <div className={styles.figureMain}>
              <HousingControls locale={locale} country={housingSelection.country} year={housingSelection.year}
                onCountry={chooseHousingCountry} onYear={next => setHousingSelection(current => ({ ...current, year: next }))} />
              <div className={`${styles.metrics} ${styles.housingMetrics}`} role="group" aria-label={t("Housing indicator", "Indicatore abitativo")}>
                {(['rent', 'purchase'] as const).map(value => <button key={value} type="button" aria-pressed={housingSelection.metric === value}
                  onClick={() => setHousingSelection(current => ({ ...current, metric: value }))}>{housingMetricName(t, value, housingSelection.country)}</button>)}
              </div>
              <div aria-live="polite">
                <h2 className={styles.territoryTitle}>{territoryName(housingSelection.country, locale)}</h2>
                <HousingFigures {...housingSelection} locale={locale} />
                <p className={styles.housingScope}>{housingDefinition(housingSelection.country, housingSelection.metric, t)}</p>
              </div>
              <Link className={styles.directoryLink} href={housingPath(locale) + '?' + housingQuery(housingSelection.country, housingSelection.year)}>
                {t("Explore housing costs", "Esplora il costo della casa")} <Icon name="arrow-up-right" />
              </Link>
            </div>
          </aside>
          <footer className={styles.atlasSources}>
            <Link href={housingPath(locale) + '?' + housingQuery(housingSelection.country, housingSelection.year) + '#housing-method'}>
              {t("Sources and methodology", "Fonti e metodologia")} <Icon name="arrow-up-right" />
            </Link>
          </footer>
        </> : <>
        <aside className={styles.figure} aria-label={t("Wealth equivalence", "Equivalenza del patrimonio")}>
          <div className={styles.figureMain}>
            <div className={styles.toolbar}>
              <Countries locale={locale} value={territory} territories={territories} onChange={chooseTerritory}
                onLocate={locateCountry} locating={locating} locationMessage={locationMessage} />
              <div className={styles.metrics} aria-label={t("Wealthiest group", "Fascia più ricca")} role="group">
                <button type="button" aria-pressed={metric === 'top01'} onClick={() => choose({ territory, comparison, metric: 'top01' })}>
                  {metricLabel({ metric: 'top01', locale })}
                </button>
                <button type="button" aria-pressed={metric === 'top1'} onClick={() => choose({ territory, comparison, metric: 'top1' })}>{metricLabel({ metric: 'top1', locale })}</button>
              </div>
            </div>
            {fromShare && <p className={styles.published}>{t("Shared view", "Vista condivisa")}</p>}
            <Outcome observation={observation} comparison={comparisonObservation} comparisonCode={comparison}
              metric={metric} territory={territory} locale={locale} year={year} playing={playing} />
            <div className={styles.figureActions}>
              <ShareButton state={selection} disabled={!hasComparableValues} />
            </div>
          </div>
          <div className={styles.detailRail} role="tablist" aria-label={t("Explore the figures", "Approfondisci")}>
            {tabs.map((name, index) => (
              <button key={name} type="button" role="tab" id={tabId + name} aria-selected={tab === name}
                aria-controls={tabId + '-panel'} tabIndex={tab === name ? 0 : -1} onClick={() => setTab(name)}
                onKeyDown={event => {
                  const movement = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                  const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1)
                    : movement ? tabs[(index + movement + tabs.length) % tabs.length] : undefined;
                  if (!next) return;
                  event.preventDefault();
                  setTab(next);
                  document.getElementById(tabId + next)?.focus();
                }}>{tabLabels[name]}</button>
            ))}
          </div>
          <div className={styles.tabPanel} role="tabpanel" id={tabId + '-panel'} aria-labelledby={tabId + tab} tabIndex={0}>
            <div className={styles.tabBody}>
              {tab === 'billionaires' && <PortraitPreview people={profiles[territory] ?? []} locale={locale} />}
              {tab === 'ranking' && <dl className={styles.tabPreview}>
                {ranking.slice(0, 3).map(({ code, value }) => <div key={code}><dt>{territoryName(code, locale)}</dt><dd>{formatShare(value, locale)}</dd></div>)}
              </dl>}
              {tab === 'breakdown' && <BreakdownPreview row={observation} locale={locale} />}
            </div>
            <div className={styles.tabActions}>
              <button className={styles.tabDetail} type="button" aria-haspopup="dialog"
                onClick={() => setPanel(tab === 'billionaires' ? 'fortunes' : tab === 'breakdown' ? 'distribution' : 'ranking')}>{tabDetail} <Icon name="arrow-up-right" /></button>
              <ShareButton state={selection} topic={tab} disabled={!hasComparableValues} compact
                label={t("Share {arg1}", "Condividi · {arg2}", { arg1: tabLabels[tab].toLowerCase(), arg2: tabLabels[tab] })} />
            </div>
          </div>
        </aside>
        <footer className={styles.atlasSources}>
          <a href={snapshot.source.url}>{snapshot.source.name} <Icon name="arrow-up-right" /></a>
          <button type="button" aria-haspopup="dialog" onClick={() => setPanel('methodology')}>{t("Methodology", "Metodo")}</button>
        </footer>
        </>}
      </main>

      {panel && (
        <SidePanel title={panelTitle[panel]} closeLabel={t("Close panel", "Chiudi pannello")} onClose={() => setPanel(null)}>
          {panel === 'distribution' && (
            <>
              <Distribution locale={locale} territory={territory} comparison={comparison}
                observation={observation} comparisonObservation={comparisonObservation} />
            </>
          )}
          {panel === 'ranking' && (
            <>
              <p className={styles.rankingCaption}>{t("{arg1} countries", "{arg1} paesi", { arg1: ranking.length })} · {metricLabel({ metric, locale })}<br />{rankingBasis}</p>
              <form method="dialog">
                <CountryRanking rows={ranking} locale={locale} active={territory} onPick={chooseTerritory} />
              </form>
              {!ranking.length && <p>{t("No country data for this year.", "Nessun dato per questo anno.")}</p>}
            </>
          )}
          {panel === 'fortunes' && <NearbyProfiles people={profiles[territory] ?? []} territory={territory} locale={locale} />}
          {panel === 'filings' && <Filings locale={locale} />}
          {panel === 'methodology' && methodology}
          {['methodology', 'distribution', 'ranking'].includes(panel) && <div className={styles.source}>
            <a href={snapshot.source.url}>{snapshot.source.name} <Icon name="arrow-up-right" /></a>
            <span>{t("Data year", "Anno dei dati")} · {year}</span>
            {sourceUpdated && <span>{t("Source checked", "Fonte verificata il")} {sourceUpdated}</span>}
          </div>}
          <div className={styles.figureActions}>
            <ShareButton state={selection} topic={panel === 'fortunes' ? 'billionaires' : panel === 'distribution' ? 'breakdown' : panel}
              disabled={!hasComparableValues} compact />
          </div>
        </SidePanel>
      )}
    </div>
  );
}
