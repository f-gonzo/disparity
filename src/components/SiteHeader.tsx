import Link from 'next/link';
import { wordmark } from '@/lib/brand';
import type { Locale } from '@/lib/contracts';
import { aboutPath, atlasPath, billionairesPath, homePath } from '@/lib/site';
import styles from './site-header.module.css';

export default function SiteHeader({ locale, section, alternateHref }: {
  locale: Locale; section: 'atlas' | 'billionaires' | 'about'; alternateHref?: string;
}) {
  const it = locale === 'it';
  const alternate = it ? 'en' : 'it';
  const path = { atlas: atlasPath, billionaires: billionairesPath, about: aboutPath }[section];

  return (
    <header className={styles.header} data-section={section}>
      <Link className={styles.brand} href={homePath(locale)} aria-label="Disparity">
        {wordmark}<span>.</span>
      </Link>
      <nav aria-label={it ? 'Sezioni' : 'Sections'}>
        <Link href={atlasPath(locale)} aria-current={section === 'atlas' ? 'page' : undefined}>{it ? 'Atlante' : 'Atlas'}</Link>
        <Link href={billionairesPath(locale)} aria-current={section === 'billionaires' ? 'page' : undefined}>{it ? 'Miliardari' : 'Billionaires'}</Link>
        <Link href={aboutPath(locale)} aria-current={section === 'about' ? 'page' : undefined}>{it ? 'Progetto' : 'About'}</Link>
      </nav>
      <div className={styles.utilities}>
        <a className={styles.github} href="https://github.com/f-gonzo/disparity" aria-label="GitHub">
          <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.64 7.64 0 0 1 4-.01c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
          </svg>
        </a>
        <Link className={styles.language} href={alternateHref ?? path(alternate)} hrefLang={alternate}
          aria-label={it ? 'Read in English' : 'Leggi in italiano'}>{it ? 'EN' : 'IT'}</Link>
      </div>
    </header>
  );
}
