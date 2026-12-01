import Icon from '@/components/Icon';
import LanguageMessages from '@/components/LanguageMessages';
import { getTranslator, messages } from '@/lib/translations';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import DocumentLocale from '@/components/DocumentLocale';
import { languageLinks, type Locale } from '@/lib/locales';
import { DIRECTORY_COUNTRIES, findBillionaires } from '@/lib/billionaire-directory';
import { directoryCountryName } from '@/lib/billionaires';
import { atlasPath, billionairesPath } from '@/lib/site';
import BillionaireDirectory from './BillionaireDirectory';
import EditorialHero from './EditorialHero';
import styles from './editorial.module.css';

export default function EditorialHome({ locale, country = '' }: { locale: Locale; country?: string }) {
  const t = getTranslator(locale);
  const initialCountry = DIRECTORY_COUNTRIES.includes(country) ? country : '';
  const all = findBillionaires();
  const countries = DIRECTORY_COUNTRIES.map(code => ({ code, name: directoryCountryName(code, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  return (
    <LanguageMessages dictionary={messages(locale)}>
      <div className={styles.editorial} lang={locale}>
        <DocumentLocale locale={locale} />
        <SiteHeader locale={locale} section="billionaires" alternates={initialCountry
          ? languageLinks(language => billionairesPath(language) + '?country=' + encodeURIComponent(initialCountry) + '#billionaires')
          : undefined} />
        <main>
          <EditorialHero locale={locale} />
          <BillionaireDirectory key={initialCountry} locale={locale} initial={initialCountry ? findBillionaires('', 0, initialCountry) : all}
            initialCountry={initialCountry} countries={countries} archiveTotal={all.total} />
        </main>
        <footer className={styles.footer}>
          <Link className={styles.atlasLink} href={atlasPath(locale)}>{t("Explore the atlas", "Esplora l’atlante")} <Icon name="arrow-up-right" /></Link>
          <a href="https://github.com/f-gonzo/disparity/blob/main/docs/sources.md">{t("Sources and methodology", "Fonti e metodo")} <Icon name="arrow-up-right" /></a>
        </footer>
      </div>
    </LanguageMessages>
  );
}
