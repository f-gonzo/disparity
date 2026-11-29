'use client';

import ShareButton from '@/components/share/ShareButton';
import { billionairesPath } from '@/lib/site';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { directoryCountryName, directoryProfilePath, directoryWorth, DIRECTORY_SOURCE, type BillionaireRow } from '@/lib/billionaires';
import { fortunePercent } from '@/lib/fortunes';
import { approximateAdults, type Locale } from '@/lib/contracts';
import styles from './editorial.module.css';

type Page = { entries: BillionaireRow[]; total: number };
export default function BillionaireDirectory({ initial, locale, initialCountry, countries, archiveTotal }: {
  initial: Page; locale: Locale; initialCountry: string; countries: string[]; archiveTotal: number;
}) {
  const it = locale === 'it';
  const [page, setPage] = useState(initial);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState(initialCountry);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const latest = useRef<AbortController | null>(null);

  const integer = new Intl.NumberFormat(locale);
  const options = countries.map(code => [code, directoryCountryName(code, locale)])
    .sort((first, second) => first[1].localeCompare(second[1], locale));

  async function load(nextQuery: string, nextCountry: string, append = false) {
    latest.current?.abort();
    if (!append && !nextQuery && nextCountry === initialCountry) {
      setPage(initial);
      setQuery('');
      setStatus('idle');
      return;
    }

    const controller = new AbortController();
    latest.current = controller;
    setStatus('loading');
    const params = new URLSearchParams({ offset: append ? String(page.entries.length) : '0', version: '2' });
    if (nextQuery) params.set('q', nextQuery);
    if (nextCountry) params.set('country', nextCountry);

    try {
      const response = await fetch('/api/billionaires?' + params, { signal: controller.signal });
      if (!response.ok) throw new Error('Directory unavailable');
      const next: Page = await response.json();
      if (controller.signal.aborted) return;
      setPage(current => append ? { ...next, entries: [...current.entries, ...next.entries] } : next);
      setQuery(nextQuery);
      setStatus('idle');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    }
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load(draft.trim(), country);
  }

  return (
    <section className={styles.directory} aria-labelledby="billionaires">
      <div className={styles.directoryHead}>
        <div>
          <h2 id="billionaires">{it ? 'I miliardari.' : 'The billionaires.'}</h2>
          <p>{it
            ? `${integer.format(archiveTotal)} patrimoni censiti nel 2025. Dati Gapminder da Forbes e Hurun.`
            : `${integer.format(archiveTotal)} fortunes recorded in 2025. Gapminder data from Forbes and Hurun.`}</p>
        </div>
        <form role="search" className={styles.search} onSubmit={search}>
          <label className={styles.countryFilter}>
            <span>{it ? 'Paese' : 'Country'}</span>
            <select value={country} onChange={event => { setCountry(event.target.value); void load(draft.trim(), event.target.value); }}>
              <option value="">{it ? 'Tutti i paesi' : 'All countries'}</option>
              {options.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <div className={styles.searchField}>
            <label htmlFor="billionaire-search">{it ? 'Cerca per nome' : 'Find a name'}</label>
            <div>
              <input id="billionaire-search" type="search" value={draft} maxLength={100}
                placeholder={it ? 'Nome o cognome' : 'First or last name'}
                onChange={event => { setDraft(event.target.value); if (!event.target.value) void load('', country); }} />
              <button type="submit" aria-label={it ? 'Cerca' : 'Search'}>↵</button>
            </div>
          </div>
        </form>
      </div>
      <div className={styles.directoryTools}>
      <div className={styles.resultsCount} role="status">
        {status === 'loading' ? (it ? 'Caricamento…' : 'Loading…') : status === 'error'
          ? (it ? 'Dati non disponibili. Riprova.' : 'Could not load results. Try again.')
          : query ? (it ? `${integer.format(page.total)} risultati per “${query}”` : `${integer.format(page.total)} results for “${query}”`)
            : (it ? `${integer.format(page.entries.length)} di ${integer.format(page.total)} voci` : `${integer.format(page.entries.length)} of ${integer.format(page.total)} entries`)}
      </div>
      <ShareButton target={{
        id: `section.${locale}.directory.${country || 'WO'}`,
        path: billionairesPath(locale) + (country ? '?country=' + encodeURIComponent(country) : '') + '#billionaires',
        locale,
      }} label={it ? 'Condividi archivio' : 'Share directory'} disabled={status === 'loading'} />
      </div>
      <div className={styles.ledgerWrap}>
        <table className={styles.ledger} aria-label={it ? 'Patrimoni dei miliardari nel 2025' : '2025 billionaire wealth'}>
          <thead>
            <tr><th scope="col">#</th><th scope="col">{it ? 'Nome' : 'Name'}</th><th scope="col">{it ? 'Origine della ricchezza' : 'Source of wealth'}</th>
              <th scope="col">{it ? 'Patrimonio · % più povero' : 'Net worth · poorest %'}</th></tr>
          </thead>
          <tbody>
            {page.entries.map(person => {
              const place = directoryCountryName(person.country, locale);
              return (
                <tr key={person.id}>
                  <td>{integer.format(person.rank)}</td>
                  <th scope="row">
                    <div className={styles.name}>
                      {person.portrait && <Image src={`/portraits/${person.portrait}.jpg`} alt="" width={40} height={46} />}
                      <div>
                        <Link href={directoryProfilePath(person.id, locale)}>{person.name} <span aria-hidden="true">↗</span></Link>
                        <span className={styles.country}>{place}</span>
                        {person.business && <span className={styles.mobileBusiness}>{person.business}</span>}
                      </div>
                    </div>
                  </th>
                  <td>{person.business || '—'}</td>
                  <td>
                    {directoryWorth(person.millions, locale)}
                    {person.worldEquivalent != null && <small className={styles.ledgerEquivalent}>
                      {it ? `il ${fortunePercent(person.worldEquivalent, locale)} più povero` : `poorest ${fortunePercent(person.worldEquivalent, locale)}`}
                      {person.worldPeople != null && <span>{approximateAdults(person.worldPeople, locale)}</span>}
                    </small>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {page.entries.length < page.total && (
        <button type="button" className={styles.more} disabled={status === 'loading'} onClick={() => void load(query, country, true)}>
          {it ? 'Mostra altri nomi' : 'Show more names'} <span aria-hidden="true">↓</span>
        </button>
      )}
      <p className={styles.directorySource}>{it ? 'Patrimoni in dollari costanti del 2021. Le percentuali indicano quanti adulti, dai più poveri al mondo in su, detengono insieme lo stesso patrimonio (WID 2024).' : 'Net worth in constant 2021 US dollars. Percentages show how many of the world’s poorest adults hold the same net wealth combined (WID 2024).'} <a href={DIRECTORY_SOURCE}>{it ? 'Dati e metodo Gapminder' : 'Gapminder data and methodology'} ↗</a></p>
    </section>
  );
}
