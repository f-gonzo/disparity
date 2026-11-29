'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { approximateAdults, equivalentAdults, formatShare, territoryName, type Locale, type Metric, type WealthSnapshot } from '@/lib/contracts';
import Map2D from './Map2D';
import { NO_DATA, PALETTE, thresholds, type MapRendererProps } from './geometry';
import styles from './atlas.module.css';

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

interface MapStageProps extends Omit<MapRendererProps, 'onHover'> {
  snapshot: WealthSnapshot;
  language: Locale;
  metric: Metric;
  year: number;
  equivalence: boolean;
  onZoom: (delta: number) => void;
  onReset: () => void;
}

export default function MapStage({ snapshot, language, metric, year, equivalence, onZoom, onReset, onPick, ...renderProps }: MapStageProps) {
  const [enhanced, setEnhanced] = useState(false);
  const [render3D, setRender3D] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const it = language === 'it';
  const label = metric === 'top01' ? (it ? 'Top 0,1%' : 'Top 0.1%') : 'Top 1%';
  const hoveredRow = hover === null ? undefined : snapshot.territories[hover]?.find(row => row.year === year);
  const hoveredValue = equivalence ? (hoveredRow?.equivalent?.[metric] ?? NaN) / 100 : hoveredRow?.[metric];
  const people = equivalence ? equivalentAdults(hoveredRow, metric) : undefined;
  const legend = thresholds(metric, equivalence);
  const caption = equivalence ? (it ? '% degli adulti più poveri' : '% of the poorest adults') : (it ? 'Quota di ricchezza' : 'Share of wealth');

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
    if (Object.hasOwn(snapshot.territories, code)) onPick(code);
  }, [snapshot, onPick]);
  const disableWebGL = useCallback(() => {
    setRender3D(false);
    setEnhanced(false);
  }, []);

  return (
    <div className={styles.stage} role="group" aria-label={it ? 'Mappa della ricchezza' : 'Wealth map'}>
      <div className={styles.mapBackdrop} aria-hidden="true" />
      <div className={styles.mapLayers} onPointerLeave={() => setHover(null)}>
        <div className={styles.mapLayer} hidden={enhanced}>
          <Map2D {...renderProps} onHover={setHover} onPick={pickAvailable} />
        </div>
        {render3D && (
          <div className={styles.mapLayer} style={{ opacity: enhanced ? 1 : 0, pointerEvents: enhanced ? 'auto' : 'none' }}>
            <MapBoundary onError={disableWebGL}>
              <Map3D {...renderProps} onHover={setHover} onPick={pickAvailable} onReady={enableWebGL} onLost={disableWebGL} />
            </MapBoundary>
          </div>
        )}
        <div className={styles.survey} key={renderProps.focus} data-focused={renderProps.focus !== 'WO'} aria-hidden="true">
          <i /><i /><span /><b />
        </div>
      </div>

      <div className={styles.mapLabel} aria-hidden="true">
        <span className={styles.mapDot} />
        <span>{caption} · {year}</span>
      </div>

      <div className={styles.mapTools}>
        <button type="button" onClick={() => onZoom(0.25)} disabled={renderProps.zoom >= 2.5} aria-label={it ? 'Ingrandisci la mappa' : 'Zoom in'} title={it ? 'Ingrandisci' : 'Zoom in'}>+</button>
        <button type="button" onClick={() => onZoom(-0.25)} disabled={renderProps.zoom <= 0.75} aria-label={it ? 'Riduci la mappa' : 'Zoom out'} title={it ? 'Riduci' : 'Zoom out'}>−</button>
        <button type="button" onClick={onReset} aria-label={it ? 'Torna alla vista atlantica' : 'Reset Atlantic view'} title={it ? 'Torna alla vista atlantica' : 'Reset Atlantic view'}>
          <span className={styles.resetIcon} aria-hidden="true" />
        </button>
      </div>

      {hover && (
        <div className={styles.mapTooltip} aria-hidden="true">
          <span>{territoryName(hover, language)}</span>
          <strong>{typeof hoveredValue === 'number' && Number.isFinite(hoveredValue) ? formatShare(hoveredValue, language) : (it ? 'Nessun dato' : 'No data')}</strong>
          {people !== undefined && <span>{approximateAdults(people, language)}</span>}
        </div>
      )}

      <div className={styles.mapLegend} aria-label={it ? `Legenda: ${label}` : `Legend: ${label}`}>
        <div className={styles.colorScale}>
          {PALETTE.map((color, index) => {
            const caption = index === 0 ? `<${legend[0]}%` : index === PALETTE.length - 1 ? `≥${legend.at(-1)}%` : `${legend[index - 1]}–${legend[index]}%`;
            return <span key={color} title={caption}><i style={{ background: color }} />{caption}</span>;
          })}
        </div>
        <span className={styles.legendMissing}><i style={{ background: NO_DATA }} />{it ? 'Senza dati' : 'No data'}</span>
      </div>
    </div>
  );
}
