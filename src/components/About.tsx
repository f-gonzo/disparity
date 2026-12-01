import Icon from '@/components/Icon';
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
import { manifesto } from '@/lib/messages/manifesto';
import DocumentLocale from './DocumentLocale';
import SiteHeader from './SiteHeader';
import styles from './about.module.css';

const github = 'https://github.com/f-gonzo/disparity';
const gurriQuote = 'Like money and marriage, legitimacy exists objectively because vast numbers of the public agree, subjectively, that it does exist. If enough people change their minds, the authorizing magic is lost.';

const copy = {
  en: {
    title: 'Wealth inequality should be impossible to ignore.',
    label: 'Manifesto',
    collaborate: 'Help us make it visible.',
    contribution: 'Disparity is an open, collaborative project. Share a comparison that changes how you see the numbers, trace an estimate back to its source, or bring a better dataset, a correction or a visual idea to the GitHub repository.',
    explore: 'Explore the atlas',
    contribute: 'Contribute on GitHub',
    sources: 'Data and methodology',
  },
  it: {
    title: 'La disparità di ricchezza dovrebbe essere impossibile da ignorare.',
    label: 'Manifesto',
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
  const editorialLocale = locale === 'it' ? 'it' : 'en';
  const editorial = manifesto[editorialLocale];
  return (
    <LanguageMessages dictionary={messages(locale)}>
      <div className={styles.page} lang={locale}>
        <DocumentLocale locale={locale} />
        <SiteHeader locale={locale} section="about" />
        <main className={styles.article}>
          <p className={styles.label}>{text.label}</p>
          <h1>{text.title}</h1>
          <div className={styles.body} lang={editorialLocale}>
            <p className={styles.lead}>{editorial.introduction}</p>
            {editorial.sections.map(({ id, heading, paragraphs }) => (
              <section key={id} className={styles.chapter} aria-labelledby={id}>
                <h2 id={id}>{heading}</h2>
                <div className={styles.paragraphs}>
                  {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </section>
            ))}
            <figure className={styles.quote} lang="en">
              <blockquote>
                <p>“{gurriQuote}”</p>
              </blockquote>
              <figcaption>
                Martin Gurri · <cite><a href="https://press.stripe.com/the-revolt-of-the-public">The Revolt of the Public</a></cite>
              </figcaption>
            </figure>
            <section className={styles.chapter} aria-labelledby="manifesto-references">
              <h2 id="manifesto-references">{editorial.references}</h2>
              <ul className={styles.references}>
                <li><a href="https://wir2026.wid.world/insight/executive-summary/" lang="en">World Inequality Report 2026</a></li>
                <li><a href="https://www.oecd.org/en/publications/mapping-trends-and-gaps-in-household-wealth-across-oecd-countries_4bb6ec53-en.html">{editorial.housingSource}</a></li>
                <li>
                  Johnny Harris · <a href="https://www.youtube.com/watch?v=4S25FfbFw4M" lang="en">Oligarchy is worse than you think</a>
                  {' '}({editorial.videoLanguage})
                </li>
              </ul>
            </section>
          </div>
          <section className={styles.contribution} aria-labelledby="contribute-heading">
            <h2 id="contribute-heading">{text.collaborate}</h2>
            <p>{text.contribution}</p>
            <div className={styles.links}>
              <ShareButton target={{ id: `section.${locale}.about`, path: aboutPath(locale), locale }} />
              <a href={github + '/issues'}>{text.contribute} <Icon name="arrow-up-right" /></a>
              <a href={github + '/blob/main/docs/sources.md'}>{text.sources} <Icon name="arrow-up-right" /></a>
              <Link href={atlasPath(locale)}>{text.explore} <Icon name="arrow-right" /></Link>
            </div>
          </section>
        </main>
      </div>
    </LanguageMessages>
  );
}
