import Link from 'next/link';
import type { Locale } from '@/lib/contracts';
import { atlasPath, billionairesPath, homePath } from '@/lib/site';
import styles from './site-header.module.css';

export default function SiteHeader({ locale, section, alternateHref }: {
  locale: Locale; section: 'atlas' | 'billionaires'; alternateHref?: string;
}) {
  const it = locale === 'it';
  const alternate = it ? 'en' : 'it';
  const path = section === 'atlas' ? atlasPath : billionairesPath;

  return (
    <header className={styles.header} data-section={section}>
      <Link className={styles.brand} href={homePath(locale)} aria-label="Disparity">
        DISPARITY<span>.</span>
      </Link>
      <nav aria-label={it ? 'Sezioni' : 'Sections'}>
        <Link href={atlasPath(locale)} aria-current={section === 'atlas' ? 'page' : undefined}>{it ? 'Atlante' : 'Atlas'}</Link>
        <Link href={billionairesPath(locale)} aria-current={section === 'billionaires' ? 'page' : undefined}>{it ? 'Miliardari' : 'Billionaires'}</Link>
      </nav>
      <div className={styles.utilities}>
        <a className={styles.github} href="https://github.com/f-gonzo/disparity" aria-label="GitHub">
          <span aria-hidden="true">{'< >'}</span> <span>GitHub</span>
        </a>
        <Link className={styles.language} href={alternateHref ?? path(alternate)} hrefLang={alternate}
          aria-label={it ? 'Read in English' : 'Leggi in italiano'}>{it ? 'EN' : 'IT'}</Link>
      </div>
    </header>
  );
}
