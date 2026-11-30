'use client';

import { useTranslations } from "@/components/LanguageMessages";
import { useId, useState, type CSSProperties } from 'react';
import ShareButton from '@/components/share/ShareButton';
import type { ReportState } from '@/lib/contracts';
import styles from './atlas.module.css';

export default function AtlasTimeline({ state, years, yearIndex, playing, initiallyOpen, canShare, onYear, onPlay, onPause }: {
  state: ReportState;
  years: number[];
  yearIndex: number;
  playing: boolean;
  initiallyOpen: boolean;
  canShare: boolean;
  onYear: (year: number) => void;
  onPlay: () => void;
  onPause: () => void;
}) {
  const t = useTranslations(state.locale);
  const [open, setOpen] = useState(initiallyOpen);
  const panelId = useId();
  const name = t("Timeline", "Cronologia");
  const range = { '--year-progress': `${years.length > 1 ? yearIndex / (years.length - 1) * 100 : 100}%` } as CSSProperties;

  return (
    <div className={styles.timelineDock} onKeyDown={event => {
      if (event.key !== 'Escape' || !open || event.defaultPrevented || (event.target as Element).closest('dialog[open]')) return;
      setOpen(false);
      onPause();
      event.currentTarget.querySelector('button')?.focus();
    }}>
      <button type="button" className={styles.timelineTrigger} aria-expanded={open} aria-controls={panelId}
        onClick={() => { if (open) onPause(); setOpen(!open); }}>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M1.5 13h13M3 10l3-3 3 1 4-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {name}<span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <section className={styles.timeline} id={panelId} aria-label={name} hidden={!open}>
        <button type="button" onClick={onPlay} disabled={years.length < 2} className={styles.playButton}
          aria-label={playing ? (t("Pause timeline", "Metti in pausa")) : (t("Play timeline", "Riproduci cronologia"))}>
          <span className={playing ? styles.pauseIcon : styles.playIcon} aria-hidden="true" />
        </button>
        <label className={styles.yearInput}>
          <span className={styles.srOnly}>{t("Data year", "Anno di riferimento")}</span>
          <input type="range" min={0} max={Math.max(1, years.length - 1)} value={yearIndex} disabled={years.length < 2}
            aria-valuetext={String(state.year)} style={range} onChange={event => onYear(years[Number(event.target.value)] ?? state.year)} />
          <span className={styles.rangeLabels} aria-hidden="true"><span>{years[0]}</span><span>{years.at(-1)}</span></span>
        </label>
        <output className={styles.yearOutput}>{state.year}</output>
        <div className={styles.timelineShare}>
          <ShareButton state={state} topic="timeline" disabled={!canShare} compact label={t("Share timeline", "Condividi la cronologia")} />
        </div>
      </section>
    </div>
  );
}
