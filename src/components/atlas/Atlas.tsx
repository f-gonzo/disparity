'use client';

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import ShareButton from '@/components/share/ShareButton';
import Filings from '@/components/Filings';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import { directoryProfilePath, directoryWorth, type BillionaireRow } from '@/lib/billionaires';
import { billionairesPath } from '@/lib/site';
import { fortunePercent } from '@/lib/fortunes';
import { metricLabel } from '@/lib/share-model';
import SidePanel from './SidePanel';
import {
  TERRITORIES, approximateAdults, equivalentAdults, formatAdultCount, formatShare, territoryName, wealthBrackets,
  type Locale, type Metric, type ReportState,
  type WealthObservation, type WealthSnapshot,
} from '@/lib/contracts';
import MapStage from './MapStage';
import { colorsForYear } from './geometry';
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

type AtlasPanel = 'distribution' | 'ranking' | 'filings' | 'methodology';

function Countries({ locale, value, territories, onChange }: {
  locale: Locale; value: string; territories: string[]; onChange: (value: string) => void;
}) {
  const options = territories.filter(code => !['WO', 'US', 'CA'].includes(code))
    .map(code => [code, territoryName(code, locale)] as const)
    .sort((first, second) => first[1].localeCompare(second[1], locale));

  return (
    <label className={styles.filter}>
      <span>{locale === 'it' ? 'Territorio' : 'Territory'}</span>
      <select value={value} onChange={event => onChange(event.target.value)}>
        <option value="WO">{territoryName('WO', locale)}</option>
        <option value="US">{territoryName('US', locale)}</option>
        {territories.includes('CA') && <option value="CA">{territoryName('CA', locale)}</option>}
        {options.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
  );
}

function TrendIcon({ playing }: { playing: boolean }) {
  return <span className={playing ? styles.pauseIcon : styles.playIcon} aria-hidden="true" />;
}

function Outcome({ observation, comparison, comparisonCode, metric, territory, locale, year, playing }: {
  observation?: WealthObservation; comparison?: WealthObservation; comparisonCode: string | null;
  metric: Metric; territory: string; locale: Locale; year: number; playing: boolean;
}) {
  const it = locale === 'it';
  const group = metricLabel({ metric, locale });
  const values = [
    { code: territory, row: observation },
    ...(comparisonCode ? [{ code: comparisonCode, row: comparison }] : []),
  ];

  return (
    <>
      <p className={styles.dataKicker}><i aria-hidden="true" />{it ? 'Patrimonio netto' : 'Net wealth'} <span>{year}</span></p>
      <div className={comparisonCode ? styles.pairedOutcomes : undefined} aria-live={playing ? 'off' : 'polite'}>
        {values.map(({ code, row }) => {
          const equivalent = row?.equivalent?.[metric];
          const share = row?.[metric];
          const adults = equivalentAdults(row, metric);
          const hasEquivalent = typeof equivalent === 'number';
          const hasShare = typeof share === 'number';
          const overlap = hasEquivalent && equivalent > (metric === 'top01' ? 99.9 : 99);
          return (
            <div key={code} className={styles.outcome}>
              <h2 className={styles.territoryTitle}>{territoryName(code, locale)}</h2>
              {hasEquivalent ? (
                <>
                  <p className={styles.statLead}>{it ? `Il ${group} ha quanto il` : `The ${group.toLowerCase()} hold as much net wealth as the poorest`}</p>
                  <div className={styles.statReadout}>
                    <p key={playing ? code : `${code}-${metric}-${year}`} className={styles.stat}>{formatShare(equivalent / 100, locale)}</p>
                    <p className={styles.statFoot}>{it ? 'degli adulti più poveri, insieme' : 'of adults, combined'}</p>
                  </div>
                  {adults !== undefined && <p className={styles.statPopulation}><span aria-hidden="true">≈</span> {formatAdultCount(adults, locale)} {it ? 'adulti' : 'adults'}</p>}
                  {overlap && <small>{it ? 'Le due fasce si sovrappongono.' : 'The two groups overlap.'}</small>}
                </>
              ) : (
                <>
                  <p className={styles.stat}>{hasShare ? formatShare(share, locale) : '—'}</p>
                  <p className={styles.statFoot}>{hasShare
                    ? (it ? `Quota del ${group}. Equivalenza non disponibile.` : `${group} wealth share. Equivalence unavailable.`)
                    : (it ? 'Dato non disponibile.' : 'Data unavailable.')}</p>
                </>
              )}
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
  const it = locale === 'it';
  return (
    <section className={styles.nearby}>
      <div className={styles.nearbyTitle}>
        <h3>{it ? 'I maggiori patrimoni' : 'Largest fortunes'}</h3>
        <Link href={billionairesPath(locale) + (territory === 'WO' ? '' : '?country=' + territory) + '#billionaires'}>{it ? 'Tutti ↗' : 'View all ↗'}</Link>
      </div>
      {people.length ? (
        <>
        <p className={styles.profileBasis}>{it ? '2025 · USD 2021 · adulti più poveri al mondo' : '2025 · 2021 USD · world’s poorest adults'}</p>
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
                    {it ? `il ${fortunePercent(person.worldEquivalent, locale)} più povero` : `poorest ${fortunePercent(person.worldEquivalent, locale)}`}
                    {person.worldPeople != null && <span className={styles.inlinePopulation}>≈ {formatAdultCount(person.worldPeople, locale)}</span>}
                  </small>}
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
          ))}
        </ul>
        </>
      ) : <p>{it ? 'Nessun profilo censito per questo territorio.' : 'No fortunes recorded for this territory.'}</p>}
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
          <button type="button" aria-current={active === code ? 'true' : undefined} onClick={() => onPick(code)}>
            <span className={styles.rankIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span>{territoryName(code, locale)}</span>
            <span className={styles.rankValue}>
              <strong>{formatShare(value, locale)}</strong>
              {adults !== undefined && <small>≈ {formatAdultCount(adults, locale)}</small>}
            </span>
            <span aria-hidden="true">↗</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function Distribution({ locale, territory, comparison, observation, comparisonObservation, year }: {
  locale: Locale; territory: string; comparison: string | null;
  observation?: WealthObservation; comparisonObservation?: WealthObservation; year: number;
}) {
  const it = locale === 'it';
  const places = [
    { code: territory, row: observation },
    ...(comparison ? [{ code: comparison, row: comparisonObservation }] : []),
  ];

  return (
    <section id="distribution" className={styles.distribution}>
      <p>{it ? 'Quanto patrimonio netto possiede ogni fascia?' : 'What share of net wealth does each group hold?'}</p>
      {places.map(({ code, row }) => {
        const middle = row ? wealthBrackets(row).middle40 : null;
        const groups = [
          { label: it ? '10% più ricco' : 'Richest 10%', value: row?.top10, fraction: .1 },
          { label: it ? '40% centrale' : 'Middle 40%', value: middle, fraction: .4 },
          { label: it ? '50% più povero' : 'Poorest 50%', value: row?.bottom50, fraction: .5 },
        ];
        return (
          <div key={code} className={styles.distributionGroup}>
            <h3>{territoryName(code, locale)} <span>{year}</span></h3>
            <ul>
              {groups.map(({ label, value, fraction }, index) => (
                <li key={label} style={{ '--step': index } as CSSProperties}>
                  <span><span>{label}</span>{row?.adults !== undefined && <small>{approximateAdults(row.adults * fraction, locale)}</small>}</span>
                  <strong>{value == null ? '—' : formatShare(value, locale)}</strong>
                  <div className={styles.distributionTrack} aria-hidden="true">
                    {value != null && <i data-negative={value < 0} style={{ width: `${Math.min(1, Math.abs(value)) * 100}%` }} />}
                  </div>
                </li>
              ))}
            </ul>
            {groups.some(group => (group.value ?? 0) < 0) &&
              <p>{it ? 'Sotto zero, i debiti del gruppo superano i suoi beni.' : 'Below zero, the group owes more than it owns.'}</p>}
          </div>
        );
      })}
    </section>
  );
}

export default function Atlas({ snapshot, locale, initialState, fromShare = false, alternateHref, methodology, profiles }: {
  snapshot: WealthSnapshot; locale: Locale; initialState?: ReportState; fromShare?: boolean;
  alternateHref?: string; methodology: ReactNode; profiles: Record<string, BillionaireRow[]>;
}) {
  const [selection, setSelection] = useState<ReportState>(() => initialState ?? {
    locale,
    revision: snapshot.revision,
    territory: 'WO',
    comparison: null,
    metric: 'top01',
    year: selectableYears(snapshot, 'WO', null, 'top01').at(-1) ?? 2024,
  });
  const [zoom, setZoom] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [panel, setPanel] = useState<AtlasPanel | null>(null);
  const reduceMotion = useSyncExternalStore(observeMotion, reducedMotion, staticMotion);
  const { territory, comparison, metric, year } = selection;
  const it = locale === 'it';
  const availableYears = useMemo(() => selectableYears(snapshot, territory, comparison, metric), [snapshot, territory, comparison, metric]);
  const years = useMemo(() => availableYears.includes(year) ? availableYears : [...availableYears, year].sort((first, second) => first - second), [availableYears, year]);
  const equivalence = Boolean(snapshot.territories.WO?.at(-1)?.equivalent);
  const colors = useMemo(() => colorsForYear(snapshot, year, metric, equivalence), [snapshot, year, metric, equivalence]);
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
      if (hash === 'billionaires') window.location.replace(billionairesPath(locale) + '#billionaires');
      if (hash === 'distribution' || hash === 'methodology' || hash === 'filings') setPanel(hash);
    }
    openHash();
    window.addEventListener('hashchange', openHash);
    return () => window.removeEventListener('hashchange', openHash);
  }, [locale]);

  function choose(next: Pick<ReportState, 'territory' | 'comparison' | 'metric'>) {
    setPlaying(false);
    setSelection(current => {
      const supportedYears = selectableYears(snapshot, next.territory, next.comparison, next.metric);
      const nextYear = supportedYears.includes(current.year) ? current.year : supportedYears.at(-1) ?? current.year;
      return { ...current, ...next, year: nextYear };
    });
  }

  function chooseTerritory(code: string) {
    setZoom(1);
    choose({ territory: code, comparison: null, metric });
  }

  function toggleHistory() {
    setHistoryOpen(current => !current);
    setPlaying(false);
  }

  function togglePlayback() {
    if (!playing && yearIndex >= years.length - 1 && years.length > 1) {
      setSelection(current => ({ ...current, year: years[0] }));
    }
    setPlaying(current => !current);
  }

  const rangeStyle = { '--year-progress': `${years.length > 1 ? yearIndex / (years.length - 1) * 100 : 100}%` } as CSSProperties;
  const sourceDate = new Date(snapshot.source.checkedAt);
  const sourceUpdated = Number.isFinite(sourceDate.valueOf()) ? new Intl.DateTimeFormat(locale, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(sourceDate) : null;

  const rankingTitle = it ? 'Paesi con più disparità' : 'Most unequal countries';
  const rankingBasis = equivalence
    ? (it ? 'Adulti più poveri con ricchezza equivalente' : 'Poorest adults with equivalent net wealth')
    : (it ? 'Quota di patrimonio netto della fascia più ricca' : 'Share of net wealth held by the top group');
  const panelTitle = {
    ranking: rankingTitle,
    distribution: it ? 'Chi possiede cosa?' : 'Who owns what?',
    filings: it ? 'Depositi SEC' : 'SEC filings',
    methodology: it ? 'Come misuriamo la ricchezza' : 'How we measure wealth',
  };

  return (
    <div className={styles.atlas}>
      <a className="skip-link" href="#atlas">{it ? 'Vai all’atlante' : 'Skip to the atlas'}</a>
      <SiteHeader locale={locale} section="atlas" alternateHref={alternateHref} />
      <main className={styles.workspace} id="atlas" lang={locale}>
        <MapStage
            snapshot={snapshot}
            language={locale}
            colors={colors}
            focus={comparison ? 'WO' : territory}
            selected={territory}
            comparison={comparison}
            reduceMotion={reduceMotion}
            zoom={zoom}
            metric={metric}
            year={year}
            equivalence={equivalence}
            onPick={chooseTerritory}
            onZoom={delta => setZoom(current => Math.min(2.5, Math.max(0.75, current + delta)))}
            onReset={() => chooseTerritory('WO')}
        />
        <header className={styles.intro}>
          <h1>{it ? <>Atlante della <em>ricchezza</em></> : <>The wealth <em>atlas</em></>}</h1>
        </header>

        <aside className={styles.figure} aria-label={it ? 'Equivalenza del patrimonio' : 'Wealth equivalence'}>
          <div className={styles.figureMain}>
            <div className={styles.toolbar}>
              <Countries locale={locale} value={territory} territories={territories} onChange={chooseTerritory} />
              <div className={styles.metrics} aria-label={it ? 'Fascia più ricca' : 'Wealthiest group'} role="group">
                <button type="button" aria-pressed={metric === 'top01'} onClick={() => choose({ territory, comparison, metric: 'top01' })}>
                  {it ? 'Top 0,1%' : 'Top 0.1%'}
                </button>
                <button type="button" aria-pressed={metric === 'top1'} onClick={() => choose({ territory, comparison, metric: 'top1' })}>Top 1%</button>
              </div>
            </div>
            {fromShare && <p className={styles.published}>{it ? 'Vista condivisa' : 'Shared view'}</p>}
            <Outcome observation={observation} comparison={comparisonObservation} comparisonCode={comparison}
              metric={metric} territory={territory} locale={locale} year={year} playing={playing} />
            <div className={styles.figureActions}>
              <button type="button" className={styles.breakdownButton} aria-haspopup="dialog" onClick={() => setPanel('distribution')}>
                {it ? 'Ripartizione' : 'Breakdown'} <span aria-hidden="true">↗</span>
              </button>
              <ShareButton state={selection} disabled={!hasComparableValues} />
            </div>
          </div>
          <div className={styles.figureLedger}>
            <section className={styles.ranking} aria-labelledby="ranking-heading">
              <div className={styles.nearbyTitle}>
                <h3 id="ranking-heading">{rankingTitle}</h3>
                <button type="button" aria-haspopup="dialog" onClick={() => setPanel('ranking')}>{it ? 'Classifica ↗' : 'Full ranking ↗'}</button>
              </div>
              <p className={styles.profileBasis}>{rankingBasis}</p>
              <CountryRanking rows={ranking.slice(0, 3)} locale={locale} active={territory} onPick={chooseTerritory} />
              {!ranking.length && <p className={styles.profileBasis}>{it ? 'Nessun dato per questo anno.' : 'No country data for this year.'}</p>}
            </section>
            <NearbyProfiles people={profiles[territory] ?? []} territory={territory} locale={locale} />
          </div>
        </aside>
        <div className={styles.timelineArea}>
          <button type="button" className={styles.historyToggle} aria-controls="atlas-timeline" aria-expanded={historyOpen} onClick={toggleHistory}>
            {it ? 'Cronologia' : 'Timeline'} <span aria-hidden="true">{historyOpen ? '−' : '+'}</span>
          </button>
          <div className={styles.timeline} id="atlas-timeline" hidden={!historyOpen}>
            <button type="button" onClick={togglePlayback} disabled={years.length < 2} className={styles.playButton}
              aria-label={playing ? (it ? 'Metti in pausa' : 'Pause timeline') : (it ? 'Riproduci cronologia' : 'Play timeline')}>
              <TrendIcon playing={playing} />
            </button>
            <label className={styles.yearInput}>
              <span className={styles.srOnly}>{it ? 'Anno di riferimento' : 'Data year'}</span>
              <input type="range" min={0} max={Math.max(1, years.length - 1)} value={yearIndex} disabled={years.length < 2}
                aria-valuetext={`${year}`} style={rangeStyle} onChange={event => {
                  setPlaying(false);
                  setSelection(current => ({ ...current, year: years[Number(event.target.value)] ?? current.year }));
                }} />
              <span className={styles.rangeLabels} aria-hidden="true"><span>{years[0]}</span><span>{years.at(-1)}</span></span>
            </label>
            <output className={styles.yearOutput}>{year}</output>
          </div>
        </div>
        <footer className={styles.atlasSources}>
          <a href={snapshot.source.url}>{snapshot.source.name} ↗</a>
          <button type="button" aria-haspopup="dialog" onClick={() => setPanel('methodology')}>{it ? 'Metodo' : 'Methodology'}</button>
          <button type="button" aria-haspopup="dialog" onClick={() => setPanel('filings')}>{it ? 'Depositi SEC' : 'SEC filings'}</button>
        </footer>
      </main>

      {panel && (
        <SidePanel title={panelTitle[panel]} closeLabel={it ? 'Chiudi pannello' : 'Close panel'} onClose={() => setPanel(null)}>
          {panel === 'distribution' && (
            <>
              <Distribution locale={locale} territory={territory} comparison={comparison} year={year}
                observation={observation} comparisonObservation={comparisonObservation} />
              <div className={styles.source}>
                <a href={snapshot.source.url}>{snapshot.source.name} ↗</a>
                {sourceUpdated && <span>{it ? 'Fonte verificata il' : 'Source checked'} {sourceUpdated}</span>}
              </div>
            </>
          )}
          {panel === 'ranking' && (
            <>
              <p className={styles.rankingCaption}>{territories.includes('CA') ? (it ? 'Canada, USA e UE' : 'Canada, US and EU') : (it ? 'USA e UE' : 'US and EU')} · {year} · {metricLabel({ metric, locale })}<br />{rankingBasis}</p>
              <CountryRanking rows={ranking} locale={locale} active={territory} onPick={code => { chooseTerritory(code); setPanel(null); }} />
              {!ranking.length && <p>{it ? 'Nessun dato per questo anno.' : 'No country data for this year.'}</p>}
            </>
          )}
          {panel === 'filings' && <Filings locale={locale} />}
          {panel === 'methodology' && methodology}
        </SidePanel>
      )}
    </div>
  );
}
