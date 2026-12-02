'use client';

import { useTranslations } from '@/components/LanguageMessages';
import { housingAmount, housingChange, housingData, housingRatioAt, usesHousingPurchaseReference, type HousingMetric } from '@/lib/housing';
import { formattingLocale, type Locale } from '@/lib/locales';
import { housingCurrency, housingFormattedRatio, housingMetricUnit, housingSigned } from './housing-copy';
import styles from './housing.module.css';

export default function HousingFigures({ country, year, metric, locale }: {
  country: string; year: number; metric: HousingMetric; locale: Locale;
}) {
  const t = useTranslations(locale);
  const ratio = housingRatioAt(country, year, metric);
  const amount = housingAmount(country, year, metric);
  const decade = housingChange(country, year, metric);
  const change = decade ?? housingChange(country, year, metric, year - 9);
  const currency = housingData[country].currency;

  if (ratio === undefined || amount === undefined) return (
    <p className={styles.unavailable}>{t("No data for this indicator in {year}.", "Dato non disponibile per questo indicatore nel {year}.", { year })}</p>
  );

  return (
    <>
      <div className={styles.kpi}>
        <strong>{housingFormattedRatio(ratio, metric, locale)}</strong>
        <span>{housingMetricUnit(t, metric)}</span>
      </div>
      <p className={styles.amount}>
        {metric === 'rent'
          ? t("{amount} average rent per month", "{amount} di affitto medio al mese", { amount: housingCurrency(amount, currency, locale) })
          : usesHousingPurchaseReference(country, metric)
            ? t("{amount} reference price", "{amount} come prezzo di riferimento", { amount: housingCurrency(amount, currency, locale) })
            : t("{amount} average purchase price", "{amount} di prezzo medio d’acquisto", { amount: housingCurrency(amount, currency, locale) })}
      </p>
      <div className={styles.change}>
        {!decade && <span>{t("No comparable data for {year}.", "Dato confrontabile per il {year} non disponibile.", { year: year - 10 })}</span>}
        {change && <>
          <span>{t("Compared with {year}", "Rispetto al {year}", { year: change.baseline })}</span>
          <strong>{housingSigned(change.ratio, locale)} {metric === 'rent' ? t("pp", "p.p.") : t("annual salaries", "stipendi annui")}</strong>
          {metric === 'rent' && <span>
            {t("{amount} per month ({percent})", "{amount} al mese ({percent})", {
              amount: housingCurrency(change.amount, currency, locale, true),
              percent: new Intl.NumberFormat(formattingLocale(locale), {
                style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero',
              }).format(change.amountPercent / 100),
            })}
          </span>}
        </>}
      </div>
    </>
  );
}
