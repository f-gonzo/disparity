'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { TERRITORIES, territoryName, type Locale } from '@/lib/contracts';
import { directoryCountryName, directoryWorth, DIRECTORY_SOURCE, type BillionaireRow } from '@/lib/billionaires';
import { archiveEquivalent, FORTUNES, fortuneCount, fortunePath, fortunePercent } from '@/lib/fortunes';
import ShareButton from '@/components/share/ShareButton';
import { archiveShareId, archiveSharePath } from '@/lib/share-artwork';
import atlas from '@/components/atlas/atlas.module.css';
import CompanyControl from './CompanyControl';
import styles from './profile.module.css';

export default function DirectoryFortune({ entry, locale, initialScope }: { entry: BillionaireRow; locale: Locale; initialScope: string }) {
  const it = locale === 'it';
  const [territory, setTerritory] = useState(initialScope);
  const featured = FORTUNES.people.find(person => person.id === entry.portrait);
  const result = archiveEquivalent(entry.millions, territory)!;
  const scopes = TERRITORIES.filter(code => code !== 'WO')
    .map(code => [code, territoryName(code, locale)] as const).sort((first, second) => first[1].localeCompare(second[1], locale));

  return (
    <>
      <div className={entry.portrait ? atlas.profileIntro : undefined}>
        {entry.portrait && (
          <div className={atlas.profilePortrait}>
            <Image src={`/portraits/${entry.portrait}.jpg`} alt={entry.name} fill sizes="112px" loading="eager" />
          </div>
        )}
        <div className={atlas.profileValue}>
          <strong>{directoryWorth(entry.millions, locale)}</strong>
          <p>{it ? 'Patrimonio 2025 · dollari costanti del 2021' : '2025 net worth · constant 2021 US dollars'}</p>
        </div>
      </div>
      <div className={atlas.equivalence}>
        <div className={atlas.equivalenceTop}>
          <h2>{it ? 'Dai più poveri in su' : 'From the poorest up'}</h2>
          <label className={atlas.srOnly} htmlFor="directory-profile-scope">{it ? 'Popolazione di confronto' : 'Population for comparison'}</label>
          <select id="directory-profile-scope" value={territory} onChange={event => setTerritory(event.target.value)}>
            <option value="WO">{territoryName('WO', locale)}</option>
            {scopes.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </div>
        <div className={atlas.equivalenceStat} aria-live="polite">
          <strong>{result.exceedsTotal ? '100%' : fortuneCount(result.count, locale)}</strong>
          <span>{result.exceedsTotal ? (it ? `degli adulti (circa ${fortuneCount(result.count, locale)})` : `of adults (about ${fortuneCount(result.count, locale)})`) : (it ? 'di adulti, circa' : 'adults, approximately')}</span>
          <p>{result.exceedsTotal
            ? (it ? 'Questa fortuna supera il patrimonio netto di tutti gli adulti del territorio.' : 'This fortune exceeds the combined net wealth of all adults in this territory.')
            : (it ? `Il ${fortunePercent(result.percentile, locale)} più povero, sommando il patrimonio netto.`
              : `The poorest ${fortunePercent(result.percentile, locale)} of adults hold this much wealth combined.`)}</p>
        </div>
        <div className={atlas.populationTrack} style={{ '--population': `${result.percentile}%` } as CSSProperties} aria-hidden="true"><i /></div>
        <p className={atlas.comparisonSources}>
          <a href={DIRECTORY_SOURCE}>Gapminder 2025</a>
          <a href="https://wid.world/data/">WID 2024</a>
          <a href="https://www.bls.gov/cpi/tables/supplemental-files/historical-cpi-u-202412.pdf">CPI-U ↗</a>
        </p>
      </div>
      <div className={atlas.profileShare}>
        <ShareButton target={{ id: archiveShareId(entry, locale, territory), path: archiveSharePath(entry.id, locale, territory), locale }} />
      </div>
      <section className={styles.archiveDetails}>
        <dl>
          <div><dt>{it ? 'Paese nell’archivio' : 'Country in the archive'}</dt><dd>{directoryCountryName(entry.country, locale)}</dd></div>
          <div><dt>{it ? 'Origine della ricchezza' : 'Source of wealth'}</dt><dd>{entry.business || '—'}</dd></div>
          <div><dt>{it ? 'Posizione nel 2025' : '2025 rank'}</dt><dd>{new Intl.NumberFormat(locale).format(entry.rank)}</dd></div>
          {entry.industry && <div><dt>{it ? 'Settore' : 'Industry'}</dt><dd>{entry.industry}</dd></div>}
          {entry.company && <div><dt>{it ? 'Azienda associata' : 'Associated company'}</dt><dd>{entry.company}</dd></div>}
        </dl>
        <CompanyControl companies={entry.companies} locale={locale} />
        <details className={atlas.profileMethod}>
          <summary>{it ? 'Metodo, fonti e foto' : 'Method, sources and photo'}</summary>
          <p>{it
            ? 'Riesprimiamo il patrimonio in dollari del 2024 usando l’indice CPI-U. Sommiamo il patrimonio netto della popolazione adulta WID, debiti inclusi, dai più poveri fino al punto di equivalenza stimato.'
            : 'We express the fortune in 2024 US dollars using CPI-U. Then we add adults’ net wealth, including debts, from the bottom of the WID distribution to the estimated crossing point.'}</p>
          {entry.photo && <p>
            {it ? 'Foto' : 'Photo'} <a href={entry.photo.source}>{entry.photo.author}</a> · {entry.photo.licenseUrl
              ? <a href={entry.photo.licenseUrl}>{entry.photo.license}</a> : entry.photo.license}
            {it ? ' · Ridimensionata, ritaglio in pagina.' : ' · Resized, cropped in the interface.'}
          </p>}
          {!entry.portrait && <p><a href={'https://commons.wikimedia.org/w/index.php?search=' + encodeURIComponent(entry.name) + '&title=Special:MediaSearch&type=image'}>
            {it ? 'Cerca un ritratto su Wikimedia Commons' : 'Look for a portrait on Wikimedia Commons'} ↗
          </a></p>}
        </details>
        {featured && (
          <Link href={fortunePath({ person: featured, edition: FORTUNES.edition, locale, territory })}>
            {it ? 'Stima Forbes · novembre 2026' : 'Forbes estimate · November 2026'} ↗
          </Link>
        )}
      </section>
    </>
  );
}
