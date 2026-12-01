'use client';

import Icon from '@/components/Icon';
import { formattingLocale } from '@/lib/locales';
import { useTranslations } from "@/components/LanguageMessages";
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type CSSProperties } from 'react';
import { TERRITORIES, territoryName, type Locale } from '@/lib/contracts';
import { directoryWorth, DIRECTORY_SOURCE, type BillionaireRow } from '@/lib/billionaires';
import { archiveEquivalent, FORTUNES, fortuneCount, fortunePath, fortunePercent } from '@/lib/fortunes';
import ShareButton from '@/components/share/ShareButton';
import { archiveShareId, archiveSharePath } from '@/lib/share-ids';
import atlas from '@/components/atlas/atlas.module.css';
import CompanyControl from './CompanyControl';
import styles from './profile.module.css';

export default function DirectoryFortune({ entry, locale, initialScope, countryName }: { entry: BillionaireRow; locale: Locale; initialScope: string; countryName: string }) {
  const t = useTranslations(locale);
  const router = useRouter();
  const [territory, setTerritory] = useState(initialScope);
  const featured = FORTUNES.people.find(person => person.id === entry.portrait);
  const result = archiveEquivalent(entry.millions, territory)!;
  const scopes = TERRITORIES.filter(code => code !== 'WO')
    .map(code => [code, territoryName(code, locale)] as const).sort((first, second) => first[1].localeCompare(second[1], formattingLocale(locale)));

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
          <p>{t("2025 net worth · constant 2021 US dollars", "Patrimonio 2025 · dollari costanti del 2021")}</p>
        </div>
      </div>
      <div className={atlas.equivalence}>
        <div className={atlas.equivalenceTop}>
          <h2>{t("From the poorest up", "Dai più poveri in su")}</h2>
          <label className={atlas.srOnly} htmlFor="directory-profile-scope">{t("Population for comparison", "Popolazione di confronto")}</label>
          <select id="directory-profile-scope" value={territory} onChange={event => {
            const next = event.target.value;
            setTerritory(next);
            router.replace(archiveSharePath(entry.id, locale, next), { scroll: false });
          }}>
            <option value="WO">{territoryName('WO', locale)}</option>
            {scopes.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </div>
        <div className={atlas.equivalenceStat} aria-live="polite">
          <strong>{result.exceedsTotal ? '100%' : fortuneCount(result.count, locale)}</strong>
          <span>{result.exceedsTotal ? (t("of adults (about {arg1})", "degli adulti (circa {arg1})", { arg1: fortuneCount(result.count, locale) })) : (t("adults, approximately", "di adulti, circa"))}</span>
          <p>{result.exceedsTotal
            ? (t("This fortune exceeds the combined net wealth of all adults in this territory.", "Questa fortuna supera il patrimonio netto di tutti gli adulti del territorio."))
            : (t("The poorest {arg1} of adults hold this much wealth combined.", "Il {arg1} più povero, sommando il patrimonio netto.", { arg1: fortunePercent(result.percentile, locale) }))}</p>
        </div>
        <div className={atlas.populationTrack} style={{ '--population': `${result.percentile}%` } as CSSProperties} aria-hidden="true"><i /></div>
        <p className={atlas.comparisonSources}>
          <a href={DIRECTORY_SOURCE}>Gapminder 2025</a>
          <a href="https://wid.world/data/">WID</a>
          <a href="https://www.bls.gov/cpi/tables/supplemental-files/historical-cpi-u-202412.pdf">CPI-U <Icon name="arrow-up-right" /></a>
        </p>
      </div>
      <div className={atlas.profileShare}>
        <ShareButton target={{ id: archiveShareId(entry, locale, territory), path: archiveSharePath(entry.id, locale, territory), locale }} />
      </div>
      <section className={styles.archiveDetails}>
        <dl>
          <div><dt>{t("Country in the archive", "Paese nell’archivio")}</dt><dd>{countryName}</dd></div>
          <div><dt>{t("Source of wealth", "Origine della ricchezza")}</dt><dd>{entry.business || '—'}</dd></div>
          <div><dt>{t("2025 rank", "Posizione nel 2025")}</dt><dd>{new Intl.NumberFormat(formattingLocale(locale)).format(entry.rank)}</dd></div>
          {entry.industry && <div><dt>{t("Industry", "Settore")}</dt><dd>{entry.industry}</dd></div>}
          {entry.company && <div><dt>{t("Associated company", "Azienda associata")}</dt><dd>{entry.company}</dd></div>}
        </dl>
        <CompanyControl companies={entry.companies} locale={locale} />
        <details className={atlas.profileMethod}>
          <summary>{t("Method, sources and photo", "Metodo, fonti e foto")}</summary>
          <p>{t("We express the fortune in 2024 US dollars using CPI-U. Then we add adults’ net wealth, including debts, from the bottom of the WID distribution to the estimated crossing point.", "Riesprimiamo il patrimonio in dollari del 2024 usando l’indice CPI-U. Sommiamo il patrimonio netto della popolazione adulta WID, debiti inclusi, dai più poveri fino al punto di equivalenza stimato.")}</p>
          <p><a href="https://wid.world/data/">WID · 2024</a></p>
          {entry.photo && <p>
            {t("Photo", "Foto")} <a href={entry.photo.source}>{entry.photo.author}</a> · {entry.photo.licenseUrl
              ? <a href={entry.photo.licenseUrl}>{entry.photo.license}</a> : entry.photo.license}
            {t(" · Resized, cropped in the interface.", " · Ridimensionata, ritaglio in pagina.")}
          </p>}
          {!entry.portrait && <p><a href={'https://commons.wikimedia.org/w/index.php?search=' + encodeURIComponent(entry.name) + '&title=Special:MediaSearch&type=image'}>
            {t("Look for a portrait on Wikimedia Commons", "Cerca un ritratto su Wikimedia Commons")} <Icon name="arrow-up-right" />
          </a></p>}
        </details>
        {featured && (
          <Link href={fortunePath({ person: featured, edition: FORTUNES.edition, locale, territory })}>
            {t("Forbes estimate · November 2026", "Stima Forbes · novembre 2026")} <Icon name="arrow-up-right" />
          </Link>
        )}
      </section>
    </>
  );
}
