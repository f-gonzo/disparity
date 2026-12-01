import Icon from '@/components/Icon';
import LanguageMessages from '@/components/LanguageMessages';
import { getTranslator, messages } from '@/lib/translations';
import Link from 'next/link';
import type { ReactNode } from 'react';
import DocumentLocale from '@/components/DocumentLocale';
import SiteHeader from '@/components/SiteHeader';
import type { Locale } from '@/lib/contracts';
import { billionairesPath } from '@/lib/site';
import atlas from '@/components/atlas/atlas.module.css';
import styles from './profile.module.css';

export default function ProfileLayout({ locale, alternates, name, children }: {
  locale: Locale; alternates: Record<Locale, string>; name: string; children: ReactNode;
}) {
  const t = getTranslator(locale);
  return (
    <LanguageMessages dictionary={messages(locale)}>
      <div className={styles.page} lang={locale}>
        <DocumentLocale locale={locale} />
        <SiteHeader locale={locale} section="billionaires" alternates={alternates} />
        <main className={styles.content}>
          <Link className={styles.back} href={billionairesPath(locale) + '#billionaires'}>
            <Icon name="arrow-left" /> {t("All billionaires", "Tutti i miliardari")}
          </Link>
          <h1>{name}</h1>
          <div className={atlas.editorialPanelTheme}>{children}</div>
        </main>
      </div>
    </LanguageMessages>
  );
}
