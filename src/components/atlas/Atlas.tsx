'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import ShareButton from '@/components/share/ShareButton';
import Filings from '@/components/Filings';
import { FORTUNES, fortuneAmount, fortuneDate, hasFortuneTerritory, type Fortune, type FortuneView } from '@/lib/fortunes';
import AtlasNavigation, { type AtlasPanel } from './AtlasNavigation';
import { FortuneDetails, FortuneShelf } from './FortuneProfiles';
import SidePanel from './SidePanel';
import {
  BRACKETS, TERRITORIES, formatShare, territoryName, wealthBrackets,
  type Bracket, type Locale, type Metric, type ReportState, type TerritoryCode,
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

function Countries({ locale, value, label, exclude, place, onChange }: {
  locale: Locale; value: string; label: string; exclude?: string; place?: string; onChange: (value: string) => void;
}) {
  const options = TERRITORIES.filter(code => code !== exclude && code !== 'WO' && code !== 'US')
    .map(code => [code, territoryName(code, locale)] as const)
    .sort((first, second) => first[1].localeCompare(second[1], locale));

  return (
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {place && <option value="">{place}</option>}
      {exclude !== 'WO' && <option value="WO">{territoryName('WO', locale)}</option>}
      {exclude !== 'US' && <option value="US">{territoryName('US', locale)}</option>}
      <optgroup label={locale === 'it' ? 'Unione europea' : 'European Union'}>
        {options.map(([code, name]) => <option value={code} key={code}>{name}</option>)}
      </optgroup>
    </select>
  );
}

function SearchTerritory({ locale, onChoose }: { locale: Locale; onChoose: (code: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const heading = useId();
  const [query, setQuery] = useState('');
  const it = locale === 'it';
  const label = it ? 'Cerca un territorio' : 'Search territories';
  const searchTerm = (text: string) => text.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '').trim();
  const needle = searchTerm(query);
  const results = TERRITORIES.map(code => ({ code, name: territoryName(code, locale) }))
    .filter(({ code, name }) => searchTerm(name).includes(needle) || searchTerm(code) === needle)
    .sort((first, second) => first.name.localeCompare(second.name, locale));

  return (
    <>
      <button type="button" className={styles.searchButton} title={label} aria-label={label} aria-haspopup="dialog" onClick={() => {
        dialog.current?.showModal();
        field.current?.focus();
      }}><span className={styles.searchIcon} aria-hidden="true" /></button>
      <dialog ref={dialog} className={styles.searchDialog} aria-labelledby={heading} onClose={() => setQuery('')}>
        <div className={styles.searchHeader}>
          <h2 id={heading}>{label}</h2>
          <button type="button" aria-label={it ? 'Chiudi' : 'Close search'} onClick={() => dialog.current?.close()}>×</button>
        </div>
        <input ref={field} type="search" aria-label={label} placeholder={it ? 'Nome del territorio' : 'Territory name'} value={query}
          onChange={event => setQuery(event.target.value)} />
        <ul>
          {results.map(({ code, name }) => (
            <li key={code}><button type="button" onClick={() => { onChoose(code); dialog.current?.close(); }}>{name}</button></li>
          ))}
        </ul>
        {results.length === 0 && <p role="status">{it ? 'Nessun territorio trovato.' : 'No territories found.'}</p>}
      </dialog>
    </>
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
  const primaryValue = observation?.[metric];
  const comparisonValue = comparison?.[metric];
  const group = metric === 'top01' ? (it ? 'top 0,1%' : 'top 0.1%') : 'top 1%';
  const values = [
    { code: territory, value: primaryValue },
    ...(comparisonCode ? [{ code: comparisonCode, value: comparisonValue }] : []),
  ];

  return (
    <>
      <p className={styles.dataKicker}><i aria-hidden="true" />{it ? `Quota del ${group}` : `${group} share`} <span>{year}</span></p>
      <div className={comparisonCode ? styles.pairedOutcomes : undefined} aria-live={playing ? 'off' : 'polite'}>
        {values.map(({ code, value }) => (
          <div key={code} className={styles.outcome}>
            <h2 className={styles.territoryTitle}>{territoryName(code, locale)}</h2>
            <p className={styles.stat} title={value == null ? (it ? 'Dato non disponibile' : 'Data unavailable') : undefined}>
              {typeof value === 'number' ? formatShare(value, locale) : '—'}
            </p>
            <div className={styles.percentRail} aria-hidden="true">
              <i style={{ width: `${Math.max(0, Math.min(100, (value ?? 0) * 100))}%` }} />
            </div>
          </div>
        ))}
      </div>
      {primaryValue == null ? (
        <p className={styles.statDescription}>{it ? `Dato non disponibile per la selezione del ${year}.` : `Data is unavailable for this selection in ${year}.`}</p>
      ) : (
        <p className={styles.statDescription}>
          {it ? 'Quota del patrimonio netto detenuta dagli adulti più ricchi.' : 'The portion of total personal net wealth held by the richest adults.'}
          {(observation?.estimated || comparison?.estimated) && <> {it ? 'Stima WID con imputazione.' : 'WID estimate with imputation.'}</>}
        </p>
      )}
    </>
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

export default function Atlas({ snapshot, locale, initialState, fromShare = false, initialFortune, alternateHref, methodology }: {
  snapshot: WealthSnapshot; locale: Locale; initialState?: ReportState; fromShare?: boolean;
  initialFortune?: FortuneView; alternateHref?: string; methodology: ReactNode;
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
  const [focus, setFocus] = useState<TerritoryCode>(() => initialState?.comparison ? 'WO' : initialState?.territory ?? 'WO');
  const [playing, setPlaying] = useState(false);
  const [panel, setPanel] = useState<AtlasPanel | 'person' | null>(initialFortune ? 'person' : null);
  const [fortune, setFortune] = useState<FortuneView>(() => initialFortune ?? {
    person: FORTUNES.people[0], territory: 'WO', edition: FORTUNES.edition, locale,
  });
  const reduceMotion = useSyncExternalStore(observeMotion, reducedMotion, staticMotion);
  const { territory, comparison, metric, year } = selection;
  const it = locale === 'it';
  const availableYears = useMemo(() => selectableYears(snapshot, territory, comparison, metric), [snapshot, territory, comparison, metric]);
  const years = useMemo(() => availableYears.includes(year) ? availableYears : [...availableYears, year].sort((first, second) => first - second), [availableYears, year]);
  const colors = useMemo(() => colorsForYear(snapshot, year, metric), [snapshot, year, metric]);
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
    if (initialFortune) return;
    function openHash() {
      const hash = window.location.hash.slice(1);
      if (hash === 'distribution' || hash === 'methodology' || hash === 'filings' || hash === 'fortunes') setPanel(hash);
    }
    openHash();
    window.addEventListener('hashchange', openHash);
    return () => window.removeEventListener('hashchange', openHash);
  }, [initialFortune]);

  function openPerson(next: Fortune, scope = territory) {
    setFortune({ person: next, territory: hasFortuneTerritory(scope) ? scope : 'WO', edition: FORTUNES.edition, locale });
    setPanel('person');
  }

  function choose(next: Pick<ReportState, 'territory' | 'comparison' | 'metric'>) {
    setPlaying(false);
    setSelection(current => {
      const supportedYears = selectableYears(snapshot, next.territory, next.comparison, next.metric);
      const nextYear = supportedYears.includes(current.year) ? current.year : supportedYears.at(-1) ?? current.year;
      return { ...current, ...next, year: nextYear };
    });
  }

  function chooseTerritory(code: string) {
    const nextComparison = code === comparison ? null : comparison;
    setFocus(nextComparison ? 'WO' : code);
    setZoom(1);
    choose({ territory: code, comparison: nextComparison, metric });
  }

  function compareTerritory(code: string) {
    setFocus(code ? 'WO' : territory);
    setZoom(1);
    choose({ territory, comparison: code || null, metric });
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
    fortunes: it ? 'I superricchi' : 'The ultra-rich',
    person: fortune.person.name,
    filings: it ? 'Depositi SEC' : 'SEC filings',
    methodology: it ? 'Come misuriamo la ricchezza' : 'How we measure wealth',
  };

  return (
    <div className={styles.atlas}>
      <a className="skip-link" href="#atlas">{it ? 'Vai all’atlante' : 'Skip to the atlas'}</a>
      <AtlasNavigation locale={locale} alternateHref={alternateHref} onOpen={setPanel} />
      <main className={styles.workspace} id="atlas" lang={locale}>
        <MapStage
            snapshot={snapshot}
            language={locale}
            colors={colors}
            focus={focus}
            selected={territory}
            comparison={comparison}
            reduceMotion={reduceMotion}
            zoom={zoom}
            metric={metric}
            year={year}
            onPick={chooseTerritory}
            onZoom={delta => setZoom(current => Math.min(2.5, Math.max(0.75, current + delta)))}
            onReset={() => chooseTerritory('WO')}
        />
        <header className={styles.intro}>
          <p className={styles.eyebrow}><span />{it ? 'Atlante globale della ricchezza' : 'Global wealth atlas'}</p>
          <h1>{it ? <>Chi ha<br /> <em>tutto?</em></> : <>Who owns<br /> <em>it all?</em></>}</h1>
        </header>

        <div className={styles.toolbar}>
          <div className={styles.filters}>
            <label className={styles.filter}>
              <span>{it ? 'Territorio' : 'Territory'}</span>
              <Countries locale={locale} value={territory} label={it ? 'Territorio' : 'Territory'} onChange={chooseTerritory} />
            </label>
            <label className={styles.filter}>
              <span>{it ? 'Confronto' : 'Compare'}</span>
              <Countries locale={locale} value={comparison ?? ''} label={it ? 'Confronto' : 'Compare'} exclude={territory} place={it ? 'Aggiungi paese' : 'Add a territory'}
                onChange={compareTerritory} />
            </label>
            <SearchTerritory locale={locale} onChoose={chooseTerritory} />
          </div>

          <div className={styles.metrics} aria-label={it ? 'Fascia più ricca' : 'Wealthiest group'} role="group">
            <button type="button" aria-pressed={metric === 'top01'} onClick={() => choose({ territory, comparison, metric: 'top01' })}>
              {it ? 'Top 0,1%' : 'Top 0.1%'}
            </button>
            <button type="button" aria-pressed={metric === 'top1'} onClick={() => choose({ territory, comparison, metric: 'top1' })}>Top 1%</button>
          </div>
        </div>

        <aside className={styles.figure} aria-label={it ? 'Quota di ricchezza' : 'Wealth share'}>
          {fromShare && <p className={styles.published}>{it ? 'Vista condivisa' : 'Shared view'}</p>}
          <Outcome observation={observation} comparison={comparisonObservation} comparisonCode={comparison}
            metric={metric} territory={territory} locale={locale} year={year} playing={playing} />
          <div className={styles.figureActions}>
            <button type="button" className={styles.breakdownButton} aria-haspopup="dialog" onClick={() => setPanel('distribution')}>
              {it ? 'Ripartizione' : 'Breakdown'} <span aria-hidden="true">↗</span>
            </button>
            <ShareButton state={selection} disabled={!hasComparableValues} />
          </div>
        </aside>
        <div className={styles.timeline}>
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
        <FortuneShelf locale={locale} onPick={openPerson} />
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
          {panel === 'fortunes' && (
            <div className={styles.roster}>
              <p><a href={FORTUNES.source}>Forbes</a> · <time dateTime={FORTUNES.date}>{fortuneDate(locale)}</time></p>
              <ol>
                {FORTUNES.people.map(item => (
                  <li key={item.id}>
                    <button type="button" onClick={() => openPerson(item)}><span>{item.name}</span><strong>{fortuneAmount(item.billions, locale)}</strong><span aria-hidden="true">↗</span></button>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {panel === 'person' && <FortuneDetails key={fortune.person.id} view={fortune}
            onTerritory={code => setFortune(current => ({ ...current, territory: code }))} />}
          {panel === 'filings' && <Filings locale={locale} />}
          {panel === 'methodology' && methodology}
        </SidePanel>
      )}
    </div>
  );
}
