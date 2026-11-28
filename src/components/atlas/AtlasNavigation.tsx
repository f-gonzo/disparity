import Link from 'next/link';
import { homePath } from '@/lib/site';
import type { Locale } from '@/lib/contracts';
import styles from './atlas.module.css';

export type AtlasPanel = 'distribution' | 'fortunes' | 'filings' | 'methodology';

export default function AtlasNavigation({ locale, alternateHref, onOpen }: {
  locale: Locale; alternateHref?: string; onOpen: (panel: AtlasPanel) => void;
}) {
  const it = locale === 'it';
  return (
    <header className={styles.navigation}>
      <Link className={styles.logo} href={homePath(locale)} aria-label={it ? 'Disparity, pagina iniziale' : 'Disparity, home'}>
        <span className={styles.logoMark} aria-hidden="true"><i /><i /><i /></span>DISPARITY<span>.</span>
      </Link>
      <nav aria-label={it ? 'Navigazione principale' : 'Main navigation'}>
        <a href="#atlas" aria-current="page">{it ? 'Atlante' : 'Atlas'}</a>
        <button type="button" aria-haspopup="dialog" onClick={() => onOpen('fortunes')}>{it ? 'Superricchi' : 'The ultra-rich'}</button>
        <button type="button" aria-haspopup="dialog" onClick={() => onOpen('filings')}>{it ? 'Depositi SEC' : 'SEC filings'}</button>
      </nav>
      <div className={styles.navEnd}>
        <button type="button" aria-haspopup="dialog" onClick={() => onOpen('methodology')}>{it ? 'Metodo' : 'Method'}</button>
        <Link className={styles.language} href={alternateHref ?? homePath(it ? 'en' : 'it')} hrefLang={it ? 'en' : 'it'} aria-label={it ? 'Read in English' : 'Leggi in italiano'}>{it ? 'EN' : 'IT'} ↗</Link>
      </div>
    </header>
  );
}
