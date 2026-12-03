'use client';

import { trackAnalytics } from "@/lib/analytics";
import { useTranslations } from "@/components/LanguageMessages";
import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { approximateAdults, equivalentAdults, formatShare, metricLabel, territoryName, type Locale, type Metric, type WealthSnapshot } from '@/lib/contracts';
import { housingData, housingRatioAt, housingThresholds, type HousingMetric } from '@/lib/housing';
import { housingFormattedRatio, housingMetricName } from '@/components/housing/housing-copy';
import Map2D from './Map2D';
import { housingMapOverview, maximumZoom, minimumZoom, NO_DATA, PALETTE, thresholds, type MapRendererProps } from './geometry';
import styles from './atlas.module.css';
import useMapGestures from './useMapGestures';

const Map3D = dynamic(() => import('./Map3D'), { ssr: false });

class MapBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface MapStageProps extends Omit<MapRendererProps, 'onHover' | 'camera'> {
  snapshot: WealthSnapshot;
  language: Locale;
  metric: Metric;
  year: number;
  equivalence: boolean;
  viewRevision: number;
  onReset: () => void;
  housing?: { metric: HousingMetric; year: number };
}

export default function MapStage({ snapshot, language, metric, year, equivalence, viewRevision, onReset, onPick, housing, ...renderProps }: MapStageProps) {
  const t = useTranslations(language);
  const [enhanced, setEnhanced] = useState(false);
  const [render3D, setRender3D] = useState(false);
  const [tourPreference, setTourPreference] = useState<boolean>();
  const [manualPause, setManualPause] = useState<number>();
  const canTour = !housing && renderProps.selected === 'WO' && !renderProps.comparison;
  const touring = canTour && manualPause !== viewRevision && (tourPreference ?? !renderProps.reduceMotion);
  const pauseTour = useCallback(() => setManualPause(viewRevision), [viewRevision]);
  const [hover, setHover] = useState<string | null>(null);
  const clearHover = useCallback(() => setHover(null), []);
  const instructions = useId();
  const surface = useRef<HTMLDivElement>(null);
  const gestures = useMapGestures(surface, renderProps.focus, viewRevision, clearHover, onReset, touring, pauseTour);
  const tooltipCountry = touring ? gestures.tourCountry : hover;
  const tooltipRow = housing || tooltipCountry === null ? undefined : snapshot.territories[tooltipCountry]?.find(row => row.year === year);
  const tooltipValue = equivalence ? (tooltipRow?.equivalent?.[metric] ?? NaN) / 100 : tooltipRow?.[metric];
  const housingValue = housing && tooltipCountry ? housingRatioAt(tooltipCountry, housing.year, housing.metric) : undefined;
  const tooltipText = housing
    ? housingValue === undefined ? undefined : housingFormattedRatio(housingValue, housing.metric, language)
    : typeof tooltipValue === 'number' && Number.isFinite(tooltipValue) ? formatShare(tooltipValue, language) : undefined;
  const people = !housing && equivalence ? equivalentAdults(tooltipRow, metric) : undefined;
  const legend = housing ? housingThresholds[housing.metric] : thresholds(metric, equivalence);
  const legendUnit = housing?.metric === 'purchase' ? '×' : '%';
  const caption = housing
    ? housing.metric === 'rent' ? t("Rent as % of pay", "Affitto in % dello stipendio") : t("Annual salaries per home", "Stipendi annui per una casa")
    : equivalence ? t("% of the poorest adults", "% degli adulti più poveri") : t("Share of wealth", "Quota di ricchezza");
  const label = housing ? caption : metricLabel({ locale: language, metric });
  const resetLabel = housing ? t("Reset housing map", "Ripristina la mappa dell’abitare") : t("Reset Atlantic view", "Torna alla vista atlantica");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (!('WebGL2RenderingContext' in window)) return;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2', { powerPreference: 'low-power' });
      if (!context) return;
      context.getExtension('WEBGL_lose_context')?.loseContext();
      setRender3D(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const enableWebGL = useCallback(() => setEnhanced(true), []);
  const pickAvailable = useCallback((code: string) => {
    if (Object.hasOwn(housing ? housingData : snapshot.territories, code)) onPick(code);
  }, [housing, snapshot, onPick]);
  const disableWebGL = useCallback(() => {
    setRender3D(false);
    setEnhanced(false);
  }, []);

  return (
    <div className={styles.stage} role="group" aria-label={housing ? t("Housing map", "Mappa dell’abitare") : t("Wealth map", "Mappa della ricchezza")}>
      <div className={styles.mapBackdrop} aria-hidden="true" />
      <p id={instructions} className={styles.srOnly}>{t("Drag or scroll with two fingers to pan, and pinch to zoom. On a keyboard use the arrow keys, plus, minus and Home.", "Trascina o scorri con due dita per spostarti, usa il pinch per lo zoom. Da tastiera usa le frecce, più, meno e Home.")}</p>
      <div ref={surface} className={styles.mapLayers} data-dragging={gestures.dragging}
        tabIndex={0} aria-describedby={instructions} role="region" aria-label={t("Interactive map", "Mappa interattiva")}
        onPointerDownCapture={gestures.pointerDown} onPointerMoveCapture={gestures.pointerMove}
        onPointerUpCapture={gestures.end} onPointerCancel={gestures.end}
        onLostPointerCapture={event => {
          // A touch pointer starts captured by a child. Transferring it to the surface is part of the drag.
          if (event.target === event.currentTarget) gestures.end(event);
        }}
        onPointerLeave={event => { clearHover(); if (!event.currentTarget.hasPointerCapture(event.pointerId)) gestures.end(event); }}
        onClickCapture={gestures.click} onKeyDown={gestures.keyboard}>
        {!enhanced && <div className={styles.mapLayer}>
          <Map2D {...renderProps} camera={gestures.camera} onHover={gestures.dragging ? clearHover : setHover} onPick={pickAvailable} />
        </div>}
        {render3D && (
          <div className={styles.mapLayer} style={{ opacity: enhanced ? 1 : 0, pointerEvents: enhanced ? 'auto' : 'none' }}>
            <MapBoundary onError={disableWebGL}>
              <Map3D {...renderProps} camera={gestures.camera} onHover={gestures.dragging ? clearHover : setHover} onPick={pickAvailable} onReady={enableWebGL} onLost={disableWebGL} />
            </MapBoundary>
          </div>
        )}
        <div className={styles.survey} key={renderProps.focus}
          data-focused={renderProps.focus !== 'WO' && renderProps.focus !== housingMapOverview} aria-hidden="true">
          <i /><i /><span /><b />
        </div>
      </div>

      <div className={styles.mapTools}>
        <button type="button" onClick={() => gestures.move(0, 0, 1.3, undefined, false)} disabled={gestures.camera.zoom * gestures.magnification >= maximumZoom - .0001} aria-label={t("Zoom in", "Ingrandisci la mappa")} title={t("Zoom in", "Ingrandisci")}>+</button>
        <button type="button" onClick={() => gestures.move(0, 0, 1 / 1.3, undefined, false)} disabled={gestures.camera.zoom * gestures.magnification <= minimumZoom + .0001} aria-label={t("Zoom out", "Riduci la mappa")} title={t("Zoom out", "Riduci")}>−</button>
        <button type="button" onClick={onReset} aria-label={resetLabel} title={resetLabel}>
          <span className={styles.resetIcon} aria-hidden="true" />
        </button>
        {canTour && <button type="button" className={styles.tourButton}
          onClick={() => {
            if (!touring) trackAnalytics("atlas_tour_start", { language });
            clearHover();
            setManualPause(undefined);
            setTourPreference(!touring);
          }}
          aria-label={touring ? (t("Pause world tour", "Metti in pausa il tour")) : (t("Play world tour", "Avvia il tour"))}>
          <span className={touring ? styles.pauseIcon : styles.playIcon} aria-hidden="true" />
          <span>{t("Tour", "Tour")}</span>
        </button>}
      </div>

      {tooltipCountry && (
        <div className={styles.mapTooltip} aria-hidden={!touring}>
          <span>{territoryName(tooltipCountry, language)}</span>
          <strong>{tooltipText ?? t("No data", "Nessun dato")}</strong>
          {housing?.metric === 'purchase' && housingValue !== undefined && <span>{housingMetricName(t, 'purchase', tooltipCountry)}</span>}
          {people !== undefined && <span>{approximateAdults(people, language)}</span>}
        </div>
      )}

      <div className={styles.mapLegend} aria-label={t("Legend: {arg1}", "Legenda: {arg1}", { arg1: label })}>
        <span className={styles.mapLabel}><i aria-hidden="true" />{caption}</span>
        <div className={styles.legendScale}>
        <div className={styles.colorScale}>
          {PALETTE.map((color, index) => {
            const caption = index === 0 ? `<${legend[0]}${legendUnit}` : index === PALETTE.length - 1 ? `≥${legend.at(-1)}${legendUnit}` : `${legend[index - 1]}–${legend[index]}${legendUnit}`;
            return <span key={color} title={caption}><i style={{ background: color }} />{caption}</span>;
          })}
        </div>
        <span className={styles.legendMissing}><i style={{ background: NO_DATA }} />{t("No data", "Senza dati")}</span>
        </div>
      </div>
    </div>
  );
}
