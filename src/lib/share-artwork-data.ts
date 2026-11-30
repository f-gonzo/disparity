import { isLocale } from './locales';
import { atlasTopicArtwork } from './atlas-topic-artwork';
import { directoryPerson } from './billionaire-directory';
import { resolveFortune } from './fortunes';
import { archiveArtwork, atlasArtwork, featuredArtwork } from './share-artwork';
import { resolveShare } from './share-data';
import { sectionArtwork } from './section-artwork';
import { getSiteOrigin } from './site';

import { messages } from './translations';
import rendererKeys from './messages/artwork-labels.json';

export function resolveArtwork(id: string) {
  const artwork = findArtwork(id);
  if (!artwork || artwork.locale === 'en' || artwork.locale === 'it') return artwork;
  const dictionary = messages(artwork.locale);
  return { ...artwork, labels: Object.fromEntries(rendererKeys.flatMap(key => dictionary[key] ? [[key, dictionary[key]]] : [])) };
}

function findArtwork(id: string): import('./share-artwork').Artwork | null {
  if (id.length > 180) return null;
  const result = resolveShare(id);
  if (result) return result.topic ? atlasTopicArtwork(result.report, result.snapshot, result.topic) : atlasArtwork(result.report, result.snapshot);

  const domain = new URL(getSiteOrigin()).hostname;
  if (id.startsWith('section.')) return sectionArtwork(id, domain);
  const view = resolveFortune(id);
  if (view) return featuredArtwork(view, domain);

  const [edition, locale, slug, scope, extra] = id.split('.');
  if (extra !== undefined || edition !== 'archive-2025' || (!isLocale(locale)) || !slug || !scope) return null;
  const entry = directoryPerson(slug);
  return entry ? archiveArtwork(entry, locale, scope, domain) : null;
}
