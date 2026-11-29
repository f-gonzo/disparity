import Link from 'next/link';
import DocumentLocale from '@/components/DocumentLocale';
import type { Locale } from '@/lib/contracts';
import { findBillionaires } from '@/lib/billionaire-directory';
import { atlasPath } from '@/lib/site';
import BillionaireDirectory from './BillionaireDirectory';
import EditorialHero from './EditorialHero';
import styles from './editorial.module.css';

export default function EditorialHome({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  return (
    <main className={styles.editorial} lang={locale}>
      <DocumentLocale locale={locale} />
      <EditorialHero locale={locale} />
      <BillionaireDirectory locale={locale} initial={findBillionaires()} />
      <footer className={styles.footer}>
        <Link className={styles.atlasLink} href={atlasPath(locale)}>{it ? 'Esplora l’atlante' : 'Explore the atlas'} <span aria-hidden="true">↗</span></Link>
        <a href="https://github.com/f-gonzo/disparity/blob/main/docs/sources.md">{it ? 'Fonti e metodo' : 'Sources and methodology'} ↗</a>
      </footer>
    </main>
  );
}
