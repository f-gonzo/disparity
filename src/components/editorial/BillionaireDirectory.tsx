'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { DIRECTORY_SOURCE, type BillionaireRow } from '@/lib/billionaires';
import type { Locale } from '@/lib/contracts';
import styles from './editorial.module.css';

type Page = { entries: BillionaireRow[]; total: number };
const iso3to2 = new Map(Object.entries({
  usa:'US', chn:'CN', ind:'IN', fra:'FR', esp:'ES', deu:'DE', ita:'IT', che:'CH', gbr:'GB', can:'CA',
  jpn:'JP', bra:'BR', rus:'RU', aus:'AU', mex:'MX', swe:'SE', idn:'ID', kor:'KR', hkg:'HK', twn:'TW',
  sau:'SA', are:'AE', sgp:'SG', nld:'NL', tha:'TH', mys:'MY', tur:'TR', zaf:'ZA', npl:'NP', nor:'NO',
  aut:'AT', bel:'BE', dnk:'DK', fin:'FI', irl:'IE', pol:'PL', cze:'CZ', grc:'GR', prt:'PT', lux:'LU',
  arg:'AR', chl:'CL', col:'CO', per:'PE', ven:'VE', phl:'PH', vnm:'VN', isr:'IL', nzl:'NZ', ukr:'UA',
  egy:'EG', nga:'NG', mar:'MA', tza:'TZ', bgd:'BD', kaz:'KZ', geo:'GE', mco:'MC', lie:'LI', cyp:'CY',
  rou:'RO', hun:'HU', svk:'SK', svn:'SI', hrv:'HR', bgr:'BG', est:'EE', ltu:'LT', lva:'LV', isl:'IS',
  lbn:'LB', omn:'OM', qat:'QA', kwt:'KW', bhs:'BS', blz:'BZ', pan:'PA', ury:'UY', ecu:'EC',
  dza:'DZ', zwe:'ZW', srb:'RS', arm:'AM', uzb:'UZ', pak:'PK', irn:'IR', irq:'IQ', mlt:'MT', mne:'ME',
  brb:'BB', kna:'KN', vct:'VC', tto:'TT', dma:'DM', hnd:'HN', gtm:'GT', slv:'SV', nic:'NI', cri:'CR',
  swz:'SZ', gbg:'GG', alb:'AL', pse:'PS', jor:'JO', kgz:'KG', aze:'AZ', mng:'MN', ago:'AO', eth:'ET', ken:'KE', bmu:'BM', mac:'MO',
}));

const profiles = new Set(['musk', 'bezos', 'page', 'dell', 'brin']);

export default function BillionaireDirectory({ initial, locale }: { initial: Page; locale: Locale }) {
  const it = locale === 'it';
  const [page, setPage] = useState(initial);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const latest = useRef<AbortController | null>(null);

  const integer = new Intl.NumberFormat(locale);
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const region = new Intl.DisplayNames(locale, { type: 'region' });

  async function load(nextQuery: string, append = false) {
    latest.current?.abort();
    if (!append && !nextQuery) {
      setPage(initial);
      setQuery('');
      setStatus('idle');
      return;
    }

    const controller = new AbortController();
    latest.current = controller;
    setStatus('loading');
    const params = new URLSearchParams({ offset: append ? String(page.entries.length) : '0' });
    if (nextQuery) params.set('q', nextQuery);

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
    void load(draft.trim());
  }

  return (
    <section className={styles.directory} aria-labelledby="billionaires">
      <div className={styles.directoryHead}>
        <div>
          <h2 id="billionaires">{it ? 'I miliardari.' : 'The billionaires.'}</h2>
          <p>{it
            ? `${integer.format(initial.total)} patrimoni censiti nel 2025. Dati Gapminder da Forbes e Hurun.`
            : `${integer.format(initial.total)} fortunes recorded in 2025. Gapminder data from Forbes and Hurun.`}</p>
        </div>
        <form role="search" className={styles.search} onSubmit={search}>
          <label htmlFor="billionaire-search">{it ? 'Cerca per nome' : 'Find a name'}</label>
          <div>
            <input id="billionaire-search" type="search" value={draft} maxLength={100}
              placeholder={it ? 'Nome o cognome' : 'First or last name'}
              onChange={event => { setDraft(event.target.value); if (!event.target.value) void load(''); }} />
            <button type="submit" aria-label={it ? 'Cerca' : 'Search'}>↵</button>
          </div>
        </form>
      </div>
      <div className={styles.resultsCount} role="status">
        {status === 'loading' ? (it ? 'Caricamento…' : 'Loading…') : status === 'error'
          ? (it ? 'Dati non disponibili. Riprova.' : 'Could not load results. Try again.')
          : query ? (it ? `${integer.format(page.total)} risultati per “${query}”` : `${integer.format(page.total)} results for “${query}”`)
            : (it ? `${integer.format(page.entries.length)} di ${integer.format(page.total)} voci` : `${integer.format(page.entries.length)} of ${integer.format(page.total)} entries`)}
      </div>
      <div className={styles.ledgerWrap}>
        <table className={styles.ledger} aria-label={it ? 'Patrimoni dei miliardari nel 2025' : '2025 billionaire wealth'}>
          <thead>
            <tr><th scope="col">#</th><th scope="col">{it ? 'Nome' : 'Name'}</th><th scope="col">{it ? 'Origine della ricchezza' : 'Source of wealth'}</th>
              <th scope="col">{it ? 'Patrimonio · USD 2021' : 'Net worth · 2021 USD'}</th></tr>
          </thead>
          <tbody>
            {page.entries.map(person => {
              const code = iso3to2.get(person.country);
              const country = code ? region.of(code) : person.country.toUpperCase();
              const detail = profiles.has(person.portrait);
              return (
                <tr key={person.id}>
                  <td>{integer.format(person.rank)}</td>
                  <th scope="row">
                    <div className={styles.name}>
                      {person.portrait && <Image src={`/portraits/${person.portrait}.jpg`} alt="" width={40} height={46} />}
                      <div>
                        {detail ? <Link href={`/p/2026-11.${locale}.${person.portrait}.WO`} title={it ? 'Apri il profilo di novembre 2026' : 'Open the November 2026 profile'}>{person.name} <span aria-hidden="true">↗</span></Link> : person.name}
                        {country && <span className={styles.country}>{country}</span>}
                        {person.business && <span className={styles.mobileBusiness}>{person.business}</span>}
                      </div>
                    </div>
                  </th>
                  <td>{person.business || '—'}</td>
                  <td>{it ? `$${amount.format(person.millions / 1000)} mld` : `$${amount.format(person.millions / 1000)}B`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {page.entries.length < page.total && (
        <button type="button" className={styles.more} disabled={status === 'loading'} onClick={() => void load(query, true)}>
          {it ? 'Mostra altri nomi' : 'Show more names'} <span aria-hidden="true">↓</span>
        </button>
      )}
      <p className={styles.directorySource}>{it ? 'Patrimoni espressi in dollari costanti del 2021.' : 'Net worth in constant 2021 US dollars.'} <a href={DIRECTORY_SOURCE}>{it ? 'Dati e metodo Gapminder' : 'Gapminder data and methodology'} ↗</a></p>
    </section>
  );
}
