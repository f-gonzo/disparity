'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { FortuneDetails } from '@/components/atlas/FortuneProfiles';
import SidePanel from '@/components/atlas/SidePanel';
import atlas from '@/components/atlas/atlas.module.css';
import type { Locale } from '@/lib/contracts';
import { FORTUNES, fortuneAmount, fortuneCount, fortuneDate, fortunePercent, wealthEquivalent } from '@/lib/fortunes';
import { atlasPath, homePath } from '@/lib/site';
import styles from './editorial.module.css';
import PortraitMotion from './PortraitMotion';

const lead = FORTUNES.people[0];
const equivalent = wealthEquivalent(lead.billions, 'WO')!;

export default function EditorialHero({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const [details, setDetails] = useState(false);
  const [territory, setTerritory] = useState('WO');
  const percentile = Math.round(equivalent.percentile);

  return (
    <section className={styles.hero} aria-labelledby="statement">
      <PortraitMotion />
      <div className={styles.masthead}>
        <span className={styles.wordmark}>DISPARITY<span>.</span></span>
        <Link className={styles.language} href={homePath(it ? 'en' : 'it')} hrefLang={it ? 'en' : 'it'} aria-label={it ? 'Read in English' : 'Leggi in italiano'}>
          {it ? 'EN' : 'IT'}
        </Link>
      </div>
      <div className={styles.statement}>
        <p className={styles.kicker}>{it ? 'Elon Musk contro il mondo' : 'Elon Musk versus the world'}</p>
        <h1 id="statement">
          <span>{it ? 'Un solo uomo.' : 'One man.'}</span>
          {it ? (
            <><span>Quanto il <strong>{percentile}%</strong></span><span>più povero.</span></>
          ) : (
            <><span>As rich as the</span><span>poorest <strong>{percentile}%.</strong></span></>
          )}
        </h1>
        <p className={styles.dek}>{it
          ? `La sua fortuna equivale al patrimonio netto cumulato di circa ${fortuneCount(equivalent.count, locale)} di adulti, dai più poveri in su.`
          : `His fortune matches the combined net wealth of the poorest ${fortuneCount(equivalent.count, locale)} adults on Earth.`}</p>
        <button type="button" aria-haspopup="dialog" className={styles.factLink} onClick={() => { setTerritory('WO'); setDetails(true); }}>
          {it ? 'Verifica e condividi' : 'See the numbers'} <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className={styles.exposure}>
        <div className={styles.measure} aria-hidden="true" style={{ '--share': `${equivalent.percentile}%` } as CSSProperties}>
          <div><i /></div>
          <span>{fortunePercent(equivalent.percentile, locale)}</span>
        </div>
        <div className={styles.exposureCaption}>
          <div>
            <a href="#billionaires">{it ? 'Esplora i miliardari' : 'See the billionaires'} <span aria-hidden="true">↓</span></a>
            <Link href={atlasPath(locale)}>{it ? 'Atlante' : 'Atlas'} <span aria-hidden="true">↗</span></Link>
          </div>
          <p>{fortuneAmount(lead.billions, locale)} · <a href={FORTUNES.source}>Forbes {fortuneDate(locale)}</a> · <a href="https://wid.world/data/">WID {FORTUNES.distribution.year}</a></p>
        </div>
      </div>
      {details && (
        <div className={atlas.editorialPanelTheme}>
          <SidePanel title={lead.name} closeLabel={it ? 'Chiudi pannello' : 'Close panel'} onClose={() => setDetails(false)}>
            <FortuneDetails view={{ person: lead, edition: FORTUNES.edition, locale, territory }} onTerritory={setTerritory} />
          </SidePanel>
        </div>
      )}
    </section>
  );
}
