'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/Icon';
import { useTranslations } from '@/components/LanguageMessages';
import ReleaseBadge from '@/components/ReleaseBadge';
import SiteHeader from '@/components/SiteHeader';
import { territoryName, type Locale } from '@/lib/contracts';
import { housingAtlasHash, housingData, housingQuery, housingRatio, housingYears, usesHousingPurchaseReference, type HousingMetric } from '@/lib/housing';
import { languageLinks, territoryLanguages } from '@/lib/locales';
import { atlasPath, housingPath } from '@/lib/site';
import HousingControls from './HousingControls';
import HousingFigures from './HousingFigures';
import { housingCurrency, housingDefinition, housingDescription, housingFormattedRatio, housingMetricName, housingSources, housingWageSource } from './housing-copy';
import styles from './housing.module.css';

function HousingHistory({ country, year, metric, locale, onYear }: {
  country: string; year: number; metric: HousingMetric; locale: Locale; onYear: (year: number) => void;
}) {
  const t = useTranslations(locale);
  const { currency, years } = housingData[country];
  const observations = housingYears.map(year => {
    const row = years.find(point => point.year === year);
    return { year, amount: row?.[metric], ratio: housingRatio(row, metric) };
  });
  const forChart = observations.map(row => metric === 'rent' ? row.amount : row.ratio);
  const maximum = Math.max(1, ...forChart.map(value => value ?? 0));
  const historyTitle = metric === 'rent'
    ? t("Average monthly rent over time", "Affitto medio mensile nel tempo")
    : t("Annual salaries needed over time", "Stipendi annui necessari nel tempo");
  const amountLabel = metric === 'rent' ? t("Monthly rent", "Affitto mensile") : usesHousingPurchaseReference(country, metric)
    ? t("Reference price", "Prezzo di riferimento") : t("Purchase price", "Prezzo d’acquisto");
  return (
    <div className={styles.history}>
      <h4>{historyTitle}</h4>
      <div className={styles.chart} role="group" aria-label={historyTitle}>
        {observations.map((point, index) => {
          const value = forChart[index];
          const text = value === undefined ? t("No data", "Nessun dato")
            : metric === 'rent' ? housingCurrency(value, currency, locale) : housingFormattedRatio(value, metric, locale);
          return (
            <button type="button" className={styles.bar} key={point.year} aria-label={`${point.year} · ${text}`}
              title={`${point.year} · ${text}`} aria-pressed={year === point.year} onClick={() => onYear(point.year)}>
              <span className={styles.track} aria-hidden="true">
                <i style={value === undefined ? undefined : { height: `${value / maximum * 100}%` }} />
              </span>
              <span className={styles.barYear} aria-hidden="true">{point.year}</span>
            </button>
          );
        })}
      </div>
      <details className={styles.tableDetails}>
        <summary>{t("View data table", "Mostra la tabella dei dati")}</summary>
        <table>
          <caption className={styles.srOnly}>{historyTitle}</caption>
          <thead><tr>
            <th scope="col">{t("Year", "Anno")}</th>
            <th scope="col">{amountLabel}</th>
            <th scope="col">{metric === 'rent' ? t("Share of gross pay", "Quota dello stipendio lordo") : t("Annual salaries", "Stipendi annui")}</th>
          </tr></thead>
          <tbody>{observations.map(({ year: pointYear, amount, ratio }) => (
            <tr key={pointYear} data-current={pointYear === year}>
              <th scope="row">{pointYear}</th>
              <td>{amount === undefined ? '—' : housingCurrency(amount, currency, locale)}</td>
              <td>{ratio === undefined ? '—' : housingFormattedRatio(ratio, metric, locale)}</td>
            </tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  );
}

export default function HousingAnalysis({ locale, initialCountry, initialYear }: {
  locale: Locale; initialCountry: string; initialYear: number;
}) {
  const t = useTranslations(locale);
  const [{ country, year }, setSelection] = useState({ country: initialCountry, year: initialYear });
  const query = housingQuery(country, year);
  const name = territoryName(country, locale);

  function choose(nextCountry: string, nextYear: number) {
    setSelection({ country: nextCountry, year: nextYear });
    window.history.replaceState(null, '', housingPath(locale) + '?' + housingQuery(nextCountry, nextYear) + window.location.hash);
  }

  return (
    <div className={styles.page} lang={locale}>
      <a className="skip-link" href="#housing-main">{t("Skip to housing data", "Vai ai dati sull’abitare")}</a>
      <SiteHeader locale={locale} section="housing" preferredLanguages={territoryLanguages[country]}
        alternates={languageLinks(code => housingPath(code) + '?' + query)} />
      <main className={styles.main} id="housing-main">
        <header className={styles.hero}>
          <div>
            <div className={styles.heroMeta}>
              <Link className={styles.back} href={atlasPath(locale) + housingAtlasHash(country, year)}>
                <Icon name="arrow-up-right" /> {t("Housing atlas", "Atlante dell’abitare")}
              </Link>
              <ReleaseBadge stage="Alpha" />
            </div>
            <h1>{t("The cost of housing", "Il costo dell’abitare")}</h1>
            <p>{housingDescription(t)}</p>
          </div>
          <HousingControls locale={locale} country={country} year={year}
            onCountry={next => choose(next, year)} onYear={next => choose(country, next)} />
        </header>
        <h2 className={styles.selection} aria-live="polite">{name} <span>{year}</span></h2>
        <div className={styles.analysisGrid}>
          {(['rent', 'purchase'] as const).map(metric => (
            <section key={metric} className={styles.card} data-metric={metric} aria-labelledby={`housing-${metric}`}>
              <h3 id={`housing-${metric}`}>{housingMetricName(t, metric, country)}</h3>
              <div className={styles.readout} aria-live="polite">
                <HousingFigures country={country} year={year} metric={metric} locale={locale} />
              </div>
              <p className={styles.scope}>{housingDefinition(country, metric, t)}</p>
              <HousingHistory country={country} year={year} metric={metric} locale={locale} onYear={next => choose(country, next)} />
            </section>
          ))}
        </div>
        <section className={styles.method} id="housing-method" aria-labelledby="housing-method-title">
          <h2 id="housing-method-title">{t("Sources and methodology", "Fonti e metodologia")}</h2>
          <p>{t(
            "We divide monthly rent by one twelfth of the average gross annual wage. For purchases, we divide the home price by the average gross annual wage. The purchase ratio expresses the price in salaries and excludes tax, fees and mortgage interest.",
            "Dividiamo l’affitto mensile per un dodicesimo dello stipendio medio annuo lordo. Per l’acquisto, dividiamo il prezzo della casa per lo stipendio medio annuo lordo. Il rapporto esprime il prezzo in stipendi ed esclude imposte, spese e interessi sul mutuo.",
          )}</p>
          <p>{t(
            "Amounts are in local currency at the prices of each year. Ten-year changes use the same series for both years. Rent and purchase definitions differ by country, so use the figures to follow each country’s own trend.",
            "Gli importi sono in valuta locale ai prezzi di ciascun anno. Le variazioni decennali usano la stessa serie per entrambi gli anni. Le definizioni di affitto e acquisto variano per paese, quindi usa i dati per seguire l’evoluzione di ciascun paese.",
          )}</p>
          <ul>
            {(['rent', 'purchase'] as const).map(metric => <li key={metric}>
              {housingMetricName(t, metric, country)} · <a href={housingSources[country][metric].url}>{housingSources[country][metric].label}</a>
            </li>)}
            <li>{t("Wages", "Stipendi")} · <a href={housingWageSource.url}>{housingWageSource.label}</a></li>
          </ul>
          {country === 'GB' && <p className={styles.attribution} lang="en">
            Contains HM Land Registry data © Crown copyright and database right 2020. This data is licensed under the Open Government Licence v3.0.
          </p>}
          {country === 'CA' && <p className={styles.attribution} lang="en">
            Adapted from Canada Mortgage and Housing Corporation, Rental Market Survey and Market Absorption Survey, 2015–2025. This does not constitute an endorsement by Canada Mortgage and Housing Corporation of this product.
          </p>}
        </section>
      </main>
    </div>
  );
}
