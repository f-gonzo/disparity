'use client';

import Icon from '@/components/Icon';
import { useTranslations } from "@/components/LanguageMessages";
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
  const t = useTranslations(locale);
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
          <span>{t("As rich as the poorest {percent}.", "Quanto il {percent} più povero.", { percent: percentile + '%' })
            .split(percentile + '%').flatMap((part, index) => index ? [<strong key={index}>{percentile}%</strong>, part] : [part])}</span>
        </h1>
        <p className={styles.dek}>{t("{arg1}’s fortune matches the combined net wealth of the poorest {arg2} adults on Earth.", "{arg1} detiene quanto circa {arg2} di adulti, sommando i patrimoni netti dai più poveri in su.", { arg1: lead.name, arg2: fortuneCount(equivalent.count, locale) })}</p>
        <div className={styles.heroActions}>
          <Link className={styles.factLink} href={href} onFocus={() => setPaused(true)}>
            {t("See the numbers", "Verifica e condividi")} <Icon name="arrow-up-right" />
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
            <a href="#billionaires">{t("See the billionaires", "Esplora i miliardari")} <Icon name="arrow-down" /></a>
            <div className={styles.rotation} aria-label={t("Featured profiles", "Profili in evidenza")}>
              <button type="button" onClick={() => step(-1)} aria-label={t("Previous profile", "Profilo precedente")}><Icon name="arrow-left" /></button>
              {!reducedMotion && (
                <button type="button" onClick={() => setPaused(current => !current)}
                  aria-label={paused ? (t("Resume rotation", "Riprendi rotazione")) : (t("Pause rotation", "Pausa rotazione"))}>
                  <Icon name={paused ? 'play' : 'pause'} />
                </button>
              )}
              <button type="button" onClick={() => step(1)} aria-label={t("Next profile", "Profilo successivo")}><Icon name="arrow-right" /></button>
            </div>
          </div>
          <p>{fortuneAmount(lead.billions, locale)} · <a href={FORTUNES.source}>Forbes {fortuneDate(locale)}</a> · <a href="https://wid.world/data/">WID</a></p>
        </div>
      </div>
    </section>
  );
}
