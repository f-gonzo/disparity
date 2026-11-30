import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import DocumentLocale from '@/components/DocumentLocale';
import type { Locale } from '@/lib/contracts';
import { DIRECTORY_COUNTRIES, findBillionaires } from '@/lib/billionaire-directory';
import { directoryCountryName } from '@/lib/billionaires';
import { atlasPath } from '@/lib/site';
import BillionaireDirectory from './BillionaireDirectory';
import EditorialHero from './EditorialHero';
import styles from './editorial.module.css';

export default function EditorialHome({ locale, country = '' }: { locale: Locale; country?: string }) {
  const it = locale === 'it';
  const initialCountry = DIRECTORY_COUNTRIES.includes(country) ? country : '';
  const all = findBillionaires();
  const countries = DIRECTORY_COUNTRIES.map(code => ({ code, name: directoryCountryName(code, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  return (
    <div className={styles.editorial} lang={locale}>
      <DocumentLocale locale={locale} />
      <SiteHeader locale={locale} section="billionaires" />
      <main>
        <EditorialHero locale={locale} />
        <BillionaireDirectory key={initialCountry} locale={locale} initial={initialCountry ? findBillionaires('', 0, initialCountry) : all}
          initialCountry={initialCountry} countries={countries} archiveTotal={all.total} />
      </main>
      <footer className={styles.footer}>
        <Link className={styles.atlasLink} href={atlasPath(locale)}>{it ? 'Esplora l’atlante' : 'Explore the atlas'} <span aria-hidden="true">↗</span></Link>
        <a href="https://github.com/f-gonzo/disparity/blob/main/docs/sources.md">{it ? 'Fonti e metodo' : 'Sources and methodology'} ↗</a>
      </footer>
    </div>
  );
}
