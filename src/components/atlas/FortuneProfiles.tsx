'use client';

import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import { TERRITORIES, territoryName, type Locale } from '@/lib/contracts';
import { FORTUNES, fortuneAmount, fortuneCount, fortuneDate, fortuneEdition, fortunePath, fortunePercent, hasFortuneTerritory,
  wealthEquivalent, type Fortune, type FortuneView } from '@/lib/fortunes';
import styles from './atlas.module.css';

export function FortuneShelf({ locale, onPick }: { locale: Locale; onPick: (person: Fortune, territory?: string) => void }) {
  const it = locale === 'it';
  const lead = FORTUNES.people[0];
  const global = wealthEquivalent(lead.billions, 'WO');
  return (
    <section className={styles.fortuneShelf} id="fortunes" aria-labelledby="fortune-shelf-title">
      <header className={styles.shelfHeader}>
        <div><span className={styles.shelfSignal} aria-hidden="true" /><h2 id="fortune-shelf-title">{it ? 'I superricchi' : 'The ultra-rich'}</h2></div>
        <a href={FORTUNES.source}>FORBES · <time dateTime={FORTUNES.date}>{fortuneDate(locale)}</time> ↗</a>
      </header>
      {global && !global.exceedsTotal && (
        <button type="button" className={styles.shelfLead} onClick={() => onPick(lead, 'WO')} aria-haspopup="dialog">
          <strong>{lead.name}</strong>
          <span aria-hidden="true">≈</span>
          <span>{it ? `${fortuneCount(global.count, locale)} di adulti` : `${fortuneCount(global.count, locale)} adults`}</span>
          <small>{it ? 'Patrimonio netto cumulato dai più poveri' : 'Combined net wealth from the poorest up'}</small>
          <span aria-hidden="true">↗</span>
        </button>
      )}
      <div className={styles.fortuneCards}>
        {FORTUNES.people.map((person, index) => (
          <button type="button" key={person.id} className={styles.fortuneCard} onClick={() => onPick(person)} aria-haspopup="dialog">
            <div className={styles.cardPortrait}>
              <Image src={`/portraits/${person.id}.jpg`} alt="" fill loading={index < 2 ? 'eager' : 'lazy'} sizes="(max-width: 700px) 60px, 82px" />
            </div>
            <div className={styles.cardCopy}>
              <span className={styles.rank}>#{String(index + 1).padStart(2, '0')}</span>
              <span className={styles.cardName}>{person.name}</span>
              <strong>{fortuneAmount(person.billions, locale)}</strong>
            </div>
            <span className={styles.cardArrow} aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function FortuneDetails({ view, onTerritory }: {
  view: FortuneView; onTerritory: (code: string) => void;
}) {
  const { person, locale, territory } = view;
  const it = locale === 'it';
  const edition = fortuneEdition(view.edition);
  const equivalent = wealthEquivalent(person.billions, territory, edition);
  const path = fortunePath(view);
  const [linkStatus, setLinkStatus] = useState('');
  const [copyFallback, setCopyFallback] = useState(false);
  const scopes = TERRITORIES.filter(code => code !== 'WO' && hasFortuneTerritory(code, edition))
    .map(code => [code, territoryName(code, locale)] as const).sort((a, b) => a[1].localeCompare(b[1], locale));

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setLinkStatus(it ? 'Link copiato.' : 'Link copied.');
    } catch {
      setCopyFallback(true);
      setLinkStatus(it ? 'Seleziona il link qui sotto per copiarlo.' : 'Select the link below to copy it.');
    }
  }

  return (
    <div className={styles.fortuneDetails}>
      <div className={styles.profileIntro}>
        <div className={styles.profilePortrait}><Image src={`/portraits/${person.id}.jpg`} alt={person.name} fill loading="eager" sizes="120px" /></div>
        <div className={styles.profileValue}>
          <p>{person.company}</p>
          <strong>{fortuneAmount(person.billions, locale)}</strong>
          <p>{it ? 'Patrimonio netto stimato' : 'Estimated net worth'}</p>
          <p className={styles.monthlyDelta}>{it ? `−${Math.abs(person.change)} mld USD sul mese precedente` : `−$${Math.abs(person.change)}B from the previous month`}</p>
        </div>
      </div>

      <div className={styles.equivalence}>
        <div className={styles.equivalenceTop}>
          <h3>{it ? 'Dai più poveri in su' : 'From the poorest up'}</h3>
          <select aria-label={it ? 'Popolazione di confronto' : 'Population for comparison'} value={territory}
            onChange={event => { setLinkStatus(''); setCopyFallback(false); onTerritory(event.target.value); }}>
            <option value="WO">{territoryName('WO', locale)}</option>
            {scopes.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </div>
        {equivalent && (
          <>
            <div className={styles.equivalenceStat} aria-live="polite">
              <strong>{equivalent.exceedsTotal ? '100%' : fortuneCount(equivalent.count, locale)}</strong>
              <span>{equivalent.exceedsTotal
                ? (it ? 'degli adulti' : 'of adults')
                : (it ? 'di adulti, circa' : 'adults, approximately')}</span>
              <p>{equivalent.exceedsTotal
                ? (it ? 'La fortuna supera il patrimonio netto complessivo di tutti gli adulti del territorio.' : 'This fortune exceeds the combined net wealth of all adults in this territory.')
                : (it ? `Il loro patrimonio netto cumulato equivale a quello di ${person.name}. Sono il ${fortunePercent(equivalent.percentile, locale)} degli adulti, ordinati dal patrimonio più basso.`
                  : `Their combined net wealth equals ${person.name}’s fortune. They represent the poorest ${fortunePercent(equivalent.percentile, locale)} of adults.`)}</p>
            </div>
            <div className={styles.populationTrack} style={{ '--population': `${equivalent.percentile}%` } as CSSProperties} aria-hidden="true"><i /></div>
            <div className={styles.populationLegend}><span>{it ? 'Più poveri' : 'Poorest'}</span><span>{it ? 'Più ricchi' : 'Richest'}</span></div>
            <p className={styles.comparisonSources}><a href={edition.source}>Forbes · {fortuneDate(locale, edition)}</a><a href="https://wid.world/data/">WID · {edition.distribution.year}</a></p>
          </>
        )}
      </div>
      <div className={styles.profileActions}>
        <button type="button" onClick={copyLink}>{it ? 'Copia link' : 'Copy link'} <span aria-hidden="true">↗</span></button>
        <a download href={`${path}/image?format=story`}>{it ? 'Scarica Story PNG' : 'Download Story PNG'} <span aria-hidden="true">↓</span></a>
      </div>
      <p className={styles.profileStatus} role="status">{linkStatus}</p>
      {copyFallback && <input className={styles.profileLink} aria-label={it ? 'Link al confronto' : 'Link to this comparison'}
        readOnly value={typeof window === 'undefined' ? path : new URL(path, window.location.origin).href} onFocus={event => event.currentTarget.select()} />}
      <details className={styles.profileMethod}>
        <summary>{it ? 'Metodo, fonti e foto' : 'Method, sources and photo'}</summary>
        <p>{it
          ? 'Sommiamo il patrimonio netto degli adulti dai più poveri in su, includendo i debiti. Se la somma raggiunge la fortuna dentro una fascia, stimiamo il punto usando il patrimonio medio della fascia. Il confronto usa dollari ai cambi di mercato e mette a confronto due date diverse senza correggere per l’inflazione.'
          : 'We add adults’ net wealth from the poorest up, including debts. When the cumulative total reaches the fortune within a group, we estimate the point using that group’s average wealth. Figures use US dollars at market exchange rates and compare two different dates without adjusting for inflation.'}</p>
        <p>{it ? 'Foto' : 'Photo'} <a href={person.photo.url}>{person.photo.author}</a> · {person.photo.licenseUrl
          ? <a href={person.photo.licenseUrl}>{person.photo.license}</a>
          : person.photo.license}{it ? ' · Ridimensionata, ritaglio in pagina.' : ' · Resized, cropped in the interface.'}</p>
      </details>
    </div>
  );
}
