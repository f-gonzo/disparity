'use client';

import { formattingLocale } from '@/lib/locales';
import { useTranslations } from "@/components/LanguageMessages";
import Image from 'next/image';
import type { CSSProperties } from 'react';
import CompanyControl from '@/components/editorial/CompanyControl';
import { featuredCompanyControl } from '@/lib/company-control';
import ShareButton from '@/components/share/ShareButton';
import { fortuneShareId } from '@/lib/share-ids';
import { TERRITORIES, territoryName } from '@/lib/contracts';
import { fortuneAmount, fortuneCount, fortuneDate, fortuneEdition, fortunePath, fortunePercent, hasFortuneTerritory,
  wealthEquivalent, type FortuneView } from '@/lib/fortunes';
import styles from './atlas.module.css';

export function FortuneDetails({ view, onTerritory }: {
  view: FortuneView; onTerritory: (code: string) => void;
}) {
  const { person, locale, territory } = view;
  const t = useTranslations(locale);
  const edition = fortuneEdition(view.edition);
  const equivalent = wealthEquivalent(person.billions, territory, edition);
  const path = fortunePath(view);
  const scopes = TERRITORIES.filter(code => code !== 'WO' && hasFortuneTerritory(code, edition))
    .map(code => [code, territoryName(code, locale)] as const).sort((a, b) => a[1].localeCompare(b[1], formattingLocale(locale)));

  return (
    <div className={styles.fortuneDetails}>
      <div className={styles.profileIntro}>
        <div className={styles.profilePortrait}><Image src={`/portraits/${person.id}.jpg`} alt={person.name} fill loading="eager" sizes="120px" /></div>
        <div className={styles.profileValue}>
          <p>{person.company}</p>
          <strong>{fortuneAmount(person.billions, locale)}</strong>
          <p>{t("Estimated net worth", "Patrimonio netto stimato")}</p>
          <p className={styles.monthlyDelta}>{t("−${arg1}B from the previous month", "−{arg1} mld USD sul mese precedente", { arg1: Math.abs(person.change) })}</p>
        </div>
      </div>

      <div className={styles.equivalence}>
        <div className={styles.equivalenceTop}>
          <h3>{t("From the poorest up", "Dai più poveri in su")}</h3>
          <select aria-label={t("Population for comparison", "Popolazione di confronto")} value={territory}
            onChange={event => onTerritory(event.target.value)}>
            <option value="WO">{territoryName('WO', locale)}</option>
            {scopes.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </div>
        {equivalent && (
          <>
            <div className={styles.equivalenceStat} aria-live="polite">
              <strong>{equivalent.exceedsTotal ? '100%' : fortuneCount(equivalent.count, locale)}</strong>
              <span>{equivalent.exceedsTotal
                ? (t("of adults (about {arg1})", "degli adulti (circa {arg1})", { arg1: fortuneCount(equivalent.count, locale) }))
                : (t("adults, approximately", "di adulti, circa"))}</span>
              <p>{equivalent.exceedsTotal
                ? (t("This fortune exceeds the combined net wealth of all adults in this territory.", "La fortuna supera il patrimonio netto complessivo di tutti gli adulti del territorio."))
                : (t("Their combined net wealth equals {arg1}’s fortune. They are the poorest {arg2} of adults.", "Il loro patrimonio netto cumulato equivale a quello di {arg1}. Sono il {arg2} degli adulti, ordinati dal patrimonio più basso.", { arg1: person.name, arg2: fortunePercent(equivalent.percentile, locale) }))}</p>
            </div>
            <div className={styles.populationTrack} style={{ '--population': `${equivalent.percentile}%` } as CSSProperties} aria-hidden="true"><i /></div>
            <div className={styles.populationLegend}><span>{t("Poorest", "Più poveri")}</span><span>{t("Richest", "Più ricchi")}</span></div>
            <p className={styles.comparisonSources}><a href={edition.source}>Forbes · {fortuneDate(locale, edition)}</a><a href="https://wid.world/data/">WID</a></p>
          </>
        )}
      </div>
      <div className={styles.profileShare}>
        <ShareButton target={{ id: fortuneShareId(view), path, locale }} />
      </div>
      <CompanyControl companies={featuredCompanyControl(person.id)} locale={locale} />
      <details className={styles.profileMethod}>
        <summary>{t("Method, sources and photo", "Metodo, fonti e foto")}</summary>
        <p>{t("We add adults’ net wealth from the poorest up, including debts. When the cumulative total reaches the fortune within a group, we estimate the point using that group’s average wealth. Figures use US dollars at market exchange rates and compare two different dates without adjusting for inflation.", "Sommiamo il patrimonio netto degli adulti dai più poveri in su, includendo i debiti. Se la somma raggiunge la fortuna dentro una fascia, stimiamo il punto usando il patrimonio medio della fascia. Il confronto usa dollari ai cambi di mercato e mette a confronto due date diverse senza correggere per l’inflazione.")}</p>
        <p><a href="https://wid.world/data/">WID · {edition.distribution.year}</a></p>
        <p>{t("Photo", "Foto")} <a href={person.photo.url}>{person.photo.author}</a> · {person.photo.licenseUrl
          ? <a href={person.photo.licenseUrl}>{person.photo.license}</a>
          : person.photo.license}{t(" · Resized, cropped in the interface.", " · Ridimensionata, ritaglio in pagina.")}</p>
      </details>
    </div>
  );
}
