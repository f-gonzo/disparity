import { translateCopy } from '@/lib/translate';
import LanguageMessages from '@/components/LanguageMessages';
import { getTranslator, messages } from '@/lib/translations';
import { artworkRevision } from '@/lib/share-version';
import type { Metadata } from 'next';
import ShareButton from '@/components/share/ShareButton';
import Link from 'next/link';
import type { Locale } from '@/lib/contracts';
import { languageLinks } from '@/lib/locales';
import { aboutPath, atlasPath } from '@/lib/site';
import DocumentLocale from './DocumentLocale';
import SiteHeader from './SiteHeader';
import styles from './about.module.css';

const github = 'https://github.com/f-gonzo/disparity';

const copy = {
  en: {
    title: 'Wealth inequality should be impossible to ignore.',
    label: 'The project',
    opening: 'A billion is easy to say and hard to picture. Disparity starts with a different question. How many people, starting with the poorest, have to put their wealth together to match a single fortune or the wealth of the richest few?',
    position: 'We see the concentration of wealth as one of the defining problems of our time, across political divides. Too often it drops out of view when public debate moves from one distraction to the next. We built Disparity to give that problem a scale people can see, discuss and share.',
    collaborate: 'Help us make it visible.',
    contribution: 'Disparity is an open, collaborative project. Share a comparison that changes how you see the numbers, trace an estimate back to its source, or bring a better dataset, a correction or a visual idea to the GitHub repository.',
    explore: 'Explore the atlas',
    contribute: 'Contribute on GitHub',
    sources: 'Data and methodology',
  },
  it: {
    title: 'La disparità di ricchezza dovrebbe essere impossibile da ignorare.',
    label: 'Il progetto',
    opening: 'Un miliardo è facile da dire e difficile da immaginare. Disparity parte da un’altra domanda. Quante persone, partendo dalle più povere, devono sommare i propri patrimoni per raggiungere la ricchezza di una sola persona o quella dei più ricchi?',
    position: 'Crediamo che la concentrazione della ricchezza sia uno dei problemi centrali del nostro tempo, al di là degli schieramenti politici. Troppo spesso sparisce dal dibattito pubblico, mentre l’attenzione si sposta da una distrazione all’altra. Abbiamo creato Disparity per rendere visibile la portata del problema e far sì che se ne possa discutere e condividere.',
    collaborate: 'Aiutaci a renderla visibile.',
    contribution: 'Disparity è un progetto aperto e collaborativo. Condividi un confronto che cambia il modo in cui leggi i numeri, risali alla fonte di una stima o proponi su GitHub una fonte migliore, una correzione o un’idea per una nuova visualizzazione.',
    explore: 'Esplora l’atlante',
    contribute: 'Contribuisci su GitHub',
    sources: 'Dati e metodologia',
  },
};

export function aboutMetadata(locale: Locale): Metadata {
  const text = translateCopy(getTranslator(locale), copy.en, copy.it);
  return {
    title: text.label + ' | Disparity',
    description: text.title,
    openGraph: { images: [{ url: '/api/share/section.' + locale + '.about/og?design=' + artworkRevision, width: 1200, height: 630 }] },
    alternates: { canonical: aboutPath(locale), languages: languageLinks(aboutPath) },
  };
}

export default function About({ locale }: { locale: Locale }) {
  const text = translateCopy(getTranslator(locale), copy.en, copy.it);
  return (
    <LanguageMessages dictionary={messages(locale)}>
      <div className={styles.page} lang={locale}>
        <DocumentLocale locale={locale} />
        <SiteHeader locale={locale} section="about" />
        <main className={styles.article}>
          <p className={styles.label}>{text.label}</p>
          <h1>{text.title}</h1>
          <div className={styles.body}>
            <p>{text.opening}</p>
            <p>{text.position}</p>
          </div>
          <section className={styles.contribution} aria-labelledby="contribute-heading">
            <h2 id="contribute-heading">{text.collaborate}</h2>
            <p>{text.contribution}</p>
            <div className={styles.links}>
              <ShareButton target={{ id: `section.${locale}.about`, path: aboutPath(locale), locale }} />
              <a href={github + '/issues'}>{text.contribute} <span aria-hidden="true">↗</span></a>
              <a href={github + '/blob/main/docs/sources.md'}>{text.sources} <span aria-hidden="true">↗</span></a>
              <Link href={atlasPath(locale)}>{text.explore} <span aria-hidden="true">→</span></Link>
            </div>
          </section>
        </main>
      </div>
    </LanguageMessages>
  );
}
