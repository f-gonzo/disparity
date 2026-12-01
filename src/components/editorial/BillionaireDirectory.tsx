'use client';

import Icon from '@/components/Icon';
import { formattingLocale } from '@/lib/locales';
import { useTranslations } from "@/components/LanguageMessages";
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
  initial: Page; locale: Locale; initialCountry: string; countries: { code: string; name: string }[]; archiveTotal: number;
}) {
  const t = useTranslations(locale);
  const [page, setPage] = useState(initial);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState(initialCountry);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const latest = useRef<AbortController | null>(null);

  const integer = new Intl.NumberFormat(formattingLocale(locale));
  const names = new Map(countries.map(({ code, name }) => [code, name]));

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
          <h2 id="billionaires">{t("The billionaires.", "I miliardari.")}</h2>
          <p>{t("{arg1} fortunes recorded in 2025. Gapminder data from Forbes and Hurun.", "{arg1} patrimoni censiti nel 2025. Dati Gapminder da Forbes e Hurun.", { arg1: integer.format(archiveTotal) })}</p>
        </div>
        <form role="search" className={styles.search} onSubmit={search}>
          <label className={styles.countryFilter}>
            <span>{t("Country", "Paese")}</span>
            <select value={country} onChange={event => { setCountry(event.target.value); void load(draft.trim(), event.target.value); }}>
              <option value="">{t("All countries", "Tutti i paesi")}</option>
              {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <div className={styles.searchField}>
            <label htmlFor="billionaire-search">{t("Find a name", "Cerca per nome")}</label>
            <div>
              <input id="billionaire-search" type="search" value={draft} maxLength={100}
                placeholder={t("First or last name", "Nome o cognome")}
                onChange={event => { setDraft(event.target.value); if (!event.target.value) void load('', country); }} />
              <button type="submit" aria-label={t("Search", "Cerca")}><Icon name="search" /></button>
            </div>
          </div>
        </form>
      </div>
      <div className={styles.directoryTools}>
      <div className={styles.resultsCount} role="status">
        {status === 'loading' ? (t("Loading…", "Caricamento…")) : status === 'error'
          ? (t("Could not load results. Try again.", "Dati non disponibili. Riprova."))
          : query ? (t("{arg1} results for “{arg2}”", "{arg1} risultati per “{arg2}”", { arg1: integer.format(page.total), arg2: query }))
            : (t("{arg1} of {arg2} entries", "{arg1} di {arg2} voci", { arg1: integer.format(page.entries.length), arg2: integer.format(page.total) }))}
      </div>
      <ShareButton target={{
        id: `section.${locale}.directory.${country || 'WO'}`,
        path: billionairesPath(locale) + (country ? '?country=' + encodeURIComponent(country) : '') + '#billionaires',
        locale,
      }} label={t("Share directory", "Condividi archivio")} disabled={status === 'loading'} />
      </div>
      <div className={styles.ledgerWrap}>
        <table className={styles.ledger} aria-label={t("2025 billionaire wealth", "Patrimoni dei miliardari nel 2025")}>
          <thead>
            <tr><th scope="col">#</th><th scope="col">{t("Name", "Nome")}</th><th scope="col">{t("Source of wealth", "Origine della ricchezza")}</th>
              <th scope="col">{t("Net worth · poorest %", "Patrimonio · % più povero")}</th></tr>
          </thead>
          <tbody>
            {page.entries.map(person => {
              const place = names.get(person.country) ?? directoryCountryName(person.country, locale);
              return (
                <tr key={person.id}>
                  <td>{integer.format(person.rank)}</td>
                  <th scope="row">
                    <div className={styles.name}>
                      {person.portrait && <Image src={`/portraits/${person.portrait}.jpg`} alt="" width={40} height={46} />}
                      <div>
                        <Link href={directoryProfilePath(person.id, locale)}>{person.name} <Icon name="arrow-up-right" /></Link>
                        <span className={styles.country}>{place}</span>
                        {person.business && <span className={styles.mobileBusiness}>{person.business}</span>}
                      </div>
                    </div>
                  </th>
                  <td>{person.business || '—'}</td>
                  <td>
                    {directoryWorth(person.millions, locale)}
                    {person.worldEquivalent != null && <small className={styles.ledgerEquivalent}>
                      {t("poorest {arg1}", "il {arg1} più povero", { arg1: fortunePercent(person.worldEquivalent, locale) })}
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
          {t("Show more names", "Mostra altri nomi")} <Icon name="arrow-down" />
        </button>
      )}
      <p className={styles.directorySource}>{t("Net worth in constant 2021 US dollars. Percentages show how many of the world’s poorest adults hold the same net wealth combined (WID).", "Patrimoni in dollari costanti del 2021. Le percentuali indicano quanti adulti, dai più poveri al mondo in su, detengono insieme lo stesso patrimonio (WID).")} <a href={DIRECTORY_SOURCE}>{t("Gapminder data and methodology", "Dati e metodo Gapminder")} <Icon name="arrow-up-right" /></a></p>
    </section>
  );
}
