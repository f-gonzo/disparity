'use client';

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import ShareButton from '@/components/share/ShareButton';
import Filings from '@/components/Filings';
import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import { directoryProfilePath, directoryWorth, type BillionaireRow } from '@/lib/billionaires';
import { billionairesPath } from '@/lib/site';
import { metricLabel } from '@/lib/share-model';
import SidePanel from './SidePanel';
import {
  BRACKETS, TERRITORIES, formatShare, territoryName, wealthBrackets,
  type Bracket, type Locale, type Metric, type ReportState,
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

const groups: Record<Locale, Record<Bracket, string>> = {
  en: { top01: 'Top 0.1%', next09: 'Next 0.9%', next9: 'Next 9%', middle40: 'Middle 40%', bottom50: 'Bottom 50%' },
  it: { top01: 'Top 0,1%', next09: 'Successivo 0,9%', next9: 'Successivo 9%', middle40: '40% centrale', bottom50: '50% inferiore' },
};

type AtlasPanel = 'distribution' | 'filings' | 'methodology';

function Countries({ locale, value, onChange }: {
  locale: Locale; value: string; onChange: (value: string) => void;
}) {
  const options = TERRITORIES.filter(code => code !== 'WO' && code !== 'US')
    .map(code => [code, territoryName(code, locale)] as const)
    .sort((first, second) => first[1].localeCompare(second[1], locale));

  return (
    <label className={styles.filter}>
      <span>{locale === 'it' ? 'Territorio' : 'Territory'}</span>
      <select value={value} onChange={event => onChange(event.target.value)}>
        <option value="WO">{territoryName('WO', locale)}</option>
        <option value="US">{territoryName('US', locale)}</option>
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
          const hasEquivalent = typeof equivalent === 'number';
          const hasShare = typeof share === 'number';
          const overlap = hasEquivalent && equivalent > (metric === 'top01' ? 99.9 : 99);
          return (
            <div key={code} className={styles.outcome}>
              <h2 className={styles.territoryTitle}>{territoryName(code, locale)}</h2>
              {hasEquivalent ? (
                <>
                  <p className={styles.statLead}>{it ? `Il ${group} ha quanto il` : `The ${group.toLowerCase()} hold as much net wealth as the poorest`}</p>
                  <p className={styles.stat}>{formatShare(equivalent / 100, locale)}</p>
                  <p className={styles.statFoot}>{it ? 'degli adulti più poveri, messi insieme.' : 'of adults, combined.'}</p>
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
        <Link href={billionairesPath(locale) + (territory === 'WO' ? '' : '?country=' + territory) + '#billionaires'}>{it ? '2025 · Tutti ↗' : '2025 · View all ↗'}</Link>
      </div>
      {people.length ? (
        <ul>
          {people.map(person => (
            <li key={person.id}>
              <Link href={directoryProfilePath(person.id, locale)}>
                {person.portrait
                  ? <Image src={`/portraits/${person.portrait}.jpg`} alt="" width={28} height={30} />
                  : <span className={styles.profileInitial} aria-hidden="true">{person.name.slice(0, 1)}</span>}
                <span>{person.name}</span>
                <strong>{directoryWorth(person.millions, locale)}</strong>
                <span aria-hidden="true">↗</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p>{it ? 'Nessun profilo censito per questo territorio.' : 'No fortunes recorded for this territory.'}</p>}
    </section>
  );
}

function Distribution({ locale, territory, comparison, observation, comparisonObservation, year }: {
  locale: Locale; territory: string; comparison: string | null;
  observation?: WealthObservation; comparisonObservation?: WealthObservation; year: number;
}) {
  const it = locale === 'it';
  const primary = observation ? wealthBrackets(observation) : null;
  const secondary = comparisonObservation ? wealthBrackets(comparisonObservation) : null;
  const values = [...Object.values(primary ?? {}), ...Object.values(secondary ?? {})]
    .filter((value): value is number => value !== null);
  const lower = Math.min(0, ...values);
  const upper = Math.max(0.5, ...values);
  const range = upper - lower;
  const zero = -lower / range * 100;

  function bar(value: number | null, color: 'primary' | 'secondary', code: string) {
    const valueLabel = typeof value === 'number' ? formatShare(value, locale) : '—';
    const start = Math.min(0, value ?? 0);
    const position = (start - lower) / range * 100;
    const width = Math.abs(value ?? 0) / range * 100;
    return (
      <div className={styles.barRow} data-series={color} key={color}>
        <div className={styles.barTrack} aria-hidden="true">
          {lower < 0 && <span className={styles.zeroLine} style={{ left: `${zero}%` }} />}
          {value !== null && <span className={styles.barFill} style={{ left: `${position}%`, width: `${width}%`, transformOrigin: value < 0 ? 'right' : 'left' }} />}
        </div>
        <span className={styles.barValue}><span className={styles.srOnly}>{territoryName(code, locale)} </span>{valueLabel}</span>
      </div>
    );
  }

  function populationHint(bracket: Bracket) {
    if (bracket === 'top01') return it ? '1 adulto su 1.000' : '1 in 1,000 adults';
    if (bracket === 'next09') return it ? 'Dal 99° al 99,9° percentile' : '99th–99.9th percentile';
    if (bracket === 'next9') return it ? 'Dal 90° al 99° percentile' : '90th–99th percentile';
    if (bracket === 'middle40') return it ? 'Dal 50° al 90° percentile' : '50th–90th percentile';
    return it ? 'Sotto il 50° percentile' : 'Below the 50th percentile';
  }

  return (
    <section id="distribution" className={styles.distribution} aria-labelledby="distribution-heading">
      <p id="distribution-heading">{it ? 'Quota di patrimonio netto per fascia della popolazione adulta.' : 'Share of net wealth by group of adults.'}</p>

      <div className={styles.chart}>
        <div className={styles.chartHeading}>
          <p>{year}</p>
          <div className={styles.chartLegend}>
            <span><i />{territoryName(territory, locale)}</span>
            {comparison && <span><i />{territoryName(comparison, locale)}</span>}
          </div>
        </div>
        <ul>
          {BRACKETS.map(bracket => (
            <li className={styles.chartRow} key={bracket}>
              <div className={styles.chartLabel}>
                <strong>{groups[locale][bracket]}</strong>
                <span>{populationHint(bracket)}</span>
              </div>
              <div className={styles.chartBars}>
                {bar(primary?.[bracket] ?? null, 'primary', territory)}
                {comparison && bar(secondary?.[bracket] ?? null, 'secondary', comparison)}
              </div>
            </li>
          ))}
        </ul>
      </div>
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

  const panelTitle = {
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
          <div className={styles.toolbar}>
            <Countries locale={locale} value={territory} onChange={chooseTerritory} />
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
          <NearbyProfiles people={profiles[territory] ?? []} territory={territory} locale={locale} />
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
          {panel === 'filings' && <Filings locale={locale} />}
          {panel === 'methodology' && methodology}
        </SidePanel>
      )}
    </div>
  );
}
