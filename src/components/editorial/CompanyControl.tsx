import { formatShare, type Locale } from '@/lib/contracts';
import type { CompanyControlRow } from '@/lib/billionaires';
import styles from './profile.module.css';

const criteria = {
  majority: { en: 'Majority voting control', it: 'Controllo della maggioranza dei voti' },
  joint: { en: 'Joint voting control of Page and Brin', it: 'Controllo congiunto dei voti di Page e Brin' },
  family: { en: 'Family group’s voting rights', it: 'Diritti di voto del gruppo familiare' },
  affiliates: { en: 'Voting control through affiliated entities', it: 'Controllo dei voti tramite entità affiliate' },
};

export default function CompanyControl({ companies, locale }: { companies?: CompanyControlRow[]; locale: Locale }) {
  if (!companies?.length) return null;
  const it = locale === 'it';
  const date = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' });

  return (
    <section className={styles.controlSection} aria-label={it ? 'Controllo societario' : 'Company control'}>
      <p>{it ? 'Controllo societario' : 'Company control'}</p>
      <ul>
        {companies.map(company => (
          <li key={company.name}>
            <strong>{company.name}</strong>
            <small>{criteria[company.basis][locale]}{company.votes != null && <> · {formatShare(company.votes, locale)}</>}</small>
            <a href={company.url}>{it ? 'Fonte' : 'Filing'} · {date.format(new Date(company.date + '-01T00:00:00Z'))} ↗</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
