import Link from 'next/link';
import { atlasPath, homePath } from '@/lib/site';
import type { Locale } from '@/lib/contracts';
import styles from './atlas.module.css';

export type AtlasPanel = 'distribution' | 'filings' | 'methodology';

export default function AtlasNavigation({ locale, alternateHref }: { locale: Locale; alternateHref?: string }) {
  const it = locale === 'it';
  return (
    <header className={styles.navigation}>
      <Link className={styles.logo} href={homePath(locale)} aria-label={it ? 'Disparity, pagina iniziale' : 'Disparity, home'}>
        DISPARITY<span>.</span>
      </Link>
      <Link className={styles.language} href={alternateHref ?? atlasPath(it ? 'en' : 'it')} hrefLang={it ? 'en' : 'it'}
        aria-label={it ? 'Read in English' : 'Leggi in italiano'}>{it ? 'EN' : 'IT'}</Link>
    </header>
  );
}
