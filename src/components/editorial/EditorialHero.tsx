'use client';

import ShareButton from '@/components/share/ShareButton';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import type { Locale } from '@/lib/contracts';
import { FORTUNES, fortuneAmount, fortuneCount, fortuneDate, fortunePath, fortunePercent, wealthEquivalent } from '@/lib/fortunes';
import styles from './editorial.module.css';
import PortraitMotion from './PortraitMotion';

const featured = FORTUNES.people;
const delay = 9000;

export default function EditorialHero({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const lead = featured[index];
  const equivalent = wealthEquivalent(lead.billions, 'WO')!;
  const percentile = Math.round(equivalent.percentile);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    function refresh() { setReducedMotion(query.matches); }
    refresh();
    query.addEventListener('change', refresh);
    return () => query.removeEventListener('change', refresh);
  }, []);

  const rotating = !paused && !reducedMotion;
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setIndex(current => (current + 1) % featured.length), delay);
    return () => window.clearTimeout(timer);
  }, [index, rotating]);

  function step(direction: number) {
    setPaused(true);
    setIndex(current => (current + direction + featured.length) % featured.length);
  }

  const href = fortunePath({ edition: FORTUNES.edition, person: lead, locale, territory: 'WO' });

  return (
    <section className={styles.hero} aria-labelledby="statement">
      <PortraitMotion key={'portrait-' + lead.id} src={`/portraits/${lead.id}.jpg`} />
      <div className={styles.statement} key={'title-' + lead.id}>
        <p className={styles.kicker}>{lead.name}</p>
        <h1 id="statement">
          {it ? (
            <><span>Quanto il <strong>{percentile}%</strong></span><span>più povero.</span></>
          ) : (
            <><span>As rich as the</span><span>poorest <strong>{percentile}%.</strong></span></>
          )}
        </h1>
        <p className={styles.dek}>{it
          ? `${lead.name} detiene quanto circa ${fortuneCount(equivalent.count, locale)} di adulti, sommando i patrimoni netti dai più poveri in su.`
          : `${lead.name}’s fortune matches the combined net wealth of the poorest ${fortuneCount(equivalent.count, locale)} adults on Earth.`}</p>
        <div className={styles.heroActions}>
        <Link className={styles.factLink} href={href} onFocus={() => setPaused(true)}>
          {it ? 'Verifica e condividi' : 'See the numbers'} <span aria-hidden="true">↗</span>
        </Link>
          <ShareButton target={{ id: href.slice(3), path: href, locale }} compact onOpen={() => setPaused(true)} />
        </div>
      </div>
      <div className={styles.exposure}>
        <div key={lead.id} className={styles.measure} aria-hidden="true" style={{ '--share': `${equivalent.percentile}%` } as CSSProperties}>
          <div><i /></div>
          <span>{fortunePercent(equivalent.percentile, locale)}</span>
        </div>
        <div className={styles.exposureCaption}>
          <div>
            <a href="#billionaires">{it ? 'Esplora i miliardari' : 'See the billionaires'} <span aria-hidden="true">↓</span></a>
            <div className={styles.rotation} aria-label={it ? 'Profili in evidenza' : 'Featured profiles'}>
              <button type="button" onClick={() => step(-1)} aria-label={it ? 'Profilo precedente' : 'Previous profile'}>←</button>
              {!reducedMotion && (
                <button type="button" onClick={() => setPaused(current => !current)}
                  aria-label={paused ? (it ? 'Riprendi rotazione' : 'Resume rotation') : (it ? 'Pausa rotazione' : 'Pause rotation')}>{paused ? '▶' : 'Ⅱ'}</button>
              )}
              <button type="button" onClick={() => step(1)} aria-label={it ? 'Profilo successivo' : 'Next profile'}>→</button>
            </div>
          </div>
          <p>{fortuneAmount(lead.billions, locale)} · <a href={FORTUNES.source}>Forbes {fortuneDate(locale)}</a> · <a href="https://wid.world/data/">WID {FORTUNES.distribution.year}</a></p>
        </div>
      </div>
    </section>
  );
}
