import Link from 'next/link';
import type { ReactNode } from 'react';
import DocumentLocale from '@/components/DocumentLocale';
import SiteHeader from '@/components/SiteHeader';
import type { Locale } from '@/lib/contracts';
import { billionairesPath } from '@/lib/site';
import atlas from '@/components/atlas/atlas.module.css';
import styles from './profile.module.css';

export default function ProfileLayout({ locale, alternateHref, name, children }: {
  locale: Locale; alternateHref: string; name: string; children: ReactNode;
}) {
  return (
    <div className={styles.page} lang={locale}>
      <DocumentLocale locale={locale} />
      <SiteHeader locale={locale} section="billionaires" alternateHref={alternateHref} />
      <main className={styles.content}>
        <Link className={styles.back} href={billionairesPath(locale) + '#billionaires'}>
          ← {locale === 'it' ? 'Tutti i miliardari' : 'All billionaires'}
        </Link>
        <h1>{name}</h1>
        <div className={atlas.editorialPanelTheme}>{children}</div>
      </main>
    </div>
  );
}
