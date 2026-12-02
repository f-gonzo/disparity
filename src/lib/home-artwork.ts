import type { Metadata } from 'next';
import { languageLinks } from './locales';
import { atlasPath, billionairesPath } from './site';
import { getTranslator } from "./translations";
import { createReportId, DEFAULT_ATLAS_METRIC, type Locale } from './contracts';
import { FORTUNES } from './fortunes';
import { artworkRevision } from './share-version';
import { getLatestSnapshot } from './wealth-data';

export function homeArtworkId(locale: Locale, atlas: boolean) {
  if (!atlas) return `${FORTUNES.edition}.${locale}.${FORTUNES.people[0].id}.WO`;
  const snapshot = getLatestSnapshot();
  const year = snapshot.territories.WO.findLast(row => row[DEFAULT_ATLAS_METRIC] !== null)?.year;
  return year && createReportId({ locale, revision: snapshot.revision, territory: 'WO', comparison: null, metric: DEFAULT_ATLAS_METRIC, year });
}

export function homeArtworkImage(locale: Locale, atlas: boolean) {
  const t = getTranslator(locale);
  const id = homeArtworkId(locale, atlas);
  if (!id) return undefined;
  const leader = FORTUNES.people[0].name;
  return {
    url: '/api/share/' + id + '/og?design=' + artworkRevision,
    width: 1200, height: 630,
    alt: atlas ? (t("World wealth atlas", "Atlante mondiale della ricchezza"))
      : (t("{arg1}’s fortune compared with the world’s poorest adults", "Il patrimonio di {arg1} a confronto con gli adulti più poveri del mondo", { arg1: leader })),
  };
}

export function homeMetadata(locale: Locale, atlas = true, image?: { url: string; width: number; height: number; alt: string }): Metadata {
  const t = getTranslator(locale);
  const route = atlas ? atlasPath : billionairesPath;
  const title = atlas
    ? (t("The wealth atlas | Disparity", "Atlante della ricchezza | Disparity"))
    : (t("Disparity | One man’s wealth", "Disparity | La ricchezza di uno"));
  const description = atlas
    ? (t("Explore wealth inequality across 35 countries and the world as a whole.", "Esplora la distribuzione della ricchezza e confronta 35 paesi e il mondo intero."))
    : (t("How much of the world’s poorest population does one fortune equal? Explore the comparison and the billionaire directory.", "Quanto vale una fortuna rispetto a quella degli adulti più poveri del mondo? Esplora il confronto e l’archivio dei miliardari."));
  const path = route(locale);

  return {
    title,
    description,
    alternates: { canonical: path, languages: { ...languageLinks(route), 'x-default': route('en') } },
    openGraph: { title, description, url: path, locale: locale === 'en' ? 'en_US' : locale === 'it' ? 'it_IT' : locale, type: 'website', siteName: 'Disparity', images: image ? [image] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : undefined },
  };
}
