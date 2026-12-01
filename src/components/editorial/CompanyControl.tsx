'use client';

import Icon from '@/components/Icon';
import { formattingLocale } from '@/lib/locales';
import { useTranslations } from "@/components/LanguageMessages";
import { formatShare, type Locale } from '@/lib/contracts';
import type { CompanyControlRow } from '@/lib/billionaires';
import styles from './profile.module.css';


export default function CompanyControl({ companies, locale }: { companies?: CompanyControlRow[]; locale: Locale }) {
  const t = useTranslations(locale);
  const criteria = {
    majority: t("Majority voting control", "Controllo della maggioranza dei voti"),
    joint: t("Joint voting control of Page and Brin", "Controllo congiunto dei voti di Page e Brin"),
    family: t("Family group’s voting rights", "Diritti di voto del gruppo familiare"),
    affiliates: t("Voting control through affiliated entities", "Controllo dei voti tramite entità affiliate"),
  };
  if (!companies?.length) return null;
  const date = new Intl.DateTimeFormat(formattingLocale(locale), { month: 'short', year: 'numeric', timeZone: 'UTC' });

  return (
    <section className={styles.controlSection} aria-label={t("Company control", "Controllo societario")}>
      <p>{t("Company control", "Controllo societario")}</p>
      <ul>
        {companies.map(company => (
          <li key={company.name}>
            <strong>{company.name}</strong>
            <small>{criteria[company.basis]}{company.votes != null && <> · {formatShare(company.votes, locale)}</>}</small>
            <a href={company.url}>{t("Filing", "Fonte")} · {date.format(new Date(company.date + '-01T00:00:00Z'))} <Icon name="arrow-up-right" /></a>
          </li>
        ))}
      </ul>
    </section>
  );
}
