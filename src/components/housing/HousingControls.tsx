'use client';

import { useTranslations } from '@/components/LanguageMessages';
import { territoryName, type Locale } from '@/lib/contracts';
import { housingCountries, housingYears } from '@/lib/housing';
import { formattingLocale } from '@/lib/locales';
import styles from './housing.module.css';

export default function HousingControls({ locale, country, year, onCountry, onYear }: {
  locale: Locale; country: string; year: number; onCountry: (country: string) => void; onYear: (year: number) => void;
}) {
  const t = useTranslations(locale);
  const countries = housingCountries.map(code => ({ code, name: territoryName(code, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, formattingLocale(locale)));
  return (
    <div className={styles.controls}>
      <label>
        <span>{t("Country", "Paese")}</span>
        <select value={country} onChange={event => onCountry(event.target.value)}>
          {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <label>
        <span>{t("Year", "Anno")}</span>
        <select value={year} onChange={event => onYear(Number(event.target.value))}>
          {housingYears.toReversed().map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
    </div>
  );
}
